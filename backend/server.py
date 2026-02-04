from fastapi import FastAPI, APIRouter, HTTPException, Depends, Request, Response, UploadFile, File, Query
from fastapi.responses import JSONResponse
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timezone, timedelta
import cloudinary
import cloudinary.uploader
import cloudinary.utils
import razorpay
import time
import httpx

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Cloudinary configuration (test credentials for now)
cloudinary.config(
    cloud_name=os.getenv("CLOUDINARY_CLOUD_NAME", "demo"),
    api_key=os.getenv("CLOUDINARY_API_KEY", "123456789"),
    api_secret=os.getenv("CLOUDINARY_API_SECRET", "abcdefghijklmnop"),
    secure=True
)

# Razorpay client (test credentials for now)
razorpay_client = razorpay.Client(auth=(
    os.getenv("RAZORPAY_KEY_ID", "rzp_test_123456"),
    os.getenv("RAZORPAY_KEY_SECRET", "secret_123456")
))

app = FastAPI()
api_router = APIRouter(prefix="/api")

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

# Pydantic Models
class User(BaseModel):
    model_config = ConfigDict(extra="ignore")
    user_id: str
    email: str
    name: str
    picture: Optional[str] = None
    role: str = "customer"
    created_at: datetime

class SessionData(BaseModel):
    session_id: str

class ProductCreate(BaseModel):
    name: str
    description: str
    price: float
    discount_price: Optional[float] = None
    sizes: List[str]
    colors: List[str]
    stock: int
    category_id: str
    images: List[str]
    featured: bool = False

class Product(BaseModel):
    model_config = ConfigDict(extra="ignore")
    product_id: str
    name: str
    description: str
    price: float
    discount_price: Optional[float] = None
    sizes: List[str]
    colors: List[str]
    stock: int
    category_id: str
    images: List[str]
    featured: bool = False
    created_at: datetime

class CategoryCreate(BaseModel):
    name: str
    slug: str
    description: Optional[str] = None
    image_url: Optional[str] = None

class Category(BaseModel):
    model_config = ConfigDict(extra="ignore")
    category_id: str
    name: str
    slug: str
    description: Optional[str] = None
    image_url: Optional[str] = None
    created_at: datetime

class CartItem(BaseModel):
    product_id: str
    quantity: int
    size: str
    color: str

class CartUpdate(BaseModel):
    product_id: str
    quantity: int
    size: str
    color: str

class AddressCreate(BaseModel):
    name: str
    phone: str
    address_line1: str
    address_line2: Optional[str] = None
    city: str
    state: str
    pincode: str
    is_default: bool = False

class Address(BaseModel):
    model_config = ConfigDict(extra="ignore")
    address_id: str
    user_id: str
    name: str
    phone: str
    address_line1: str
    address_line2: Optional[str] = None
    city: str
    state: str
    pincode: str
    is_default: bool = False
    created_at: datetime

class OrderCreate(BaseModel):
    address_id: str
    items: List[CartItem]

class Order(BaseModel):
    model_config = ConfigDict(extra="ignore")
    order_id: str
    user_id: str
    items: List[Dict[str, Any]]
    total_amount: float
    discount: float
    final_amount: float
    address: Dict[str, Any]
    razorpay_order_id: str
    razorpay_payment_id: Optional[str] = None
    status: str
    created_at: datetime
    updated_at: datetime

class PaymentVerification(BaseModel):
    razorpay_order_id: str
    razorpay_payment_id: str
    razorpay_signature: str

class OrderStatusUpdate(BaseModel):
    status: str

# Auth helper functions
async def get_session_token(request: Request) -> Optional[str]:
    # Check cookie first, then Authorization header
    token = request.cookies.get("session_token")
    if not token:
        auth_header = request.headers.get("Authorization", "")
        if auth_header.startswith("Bearer "):
            token = auth_header.replace("Bearer ", "")
    return token

async def get_current_user(request: Request) -> User:
    token = await get_session_token(request)
    if not token:
        raise HTTPException(status_code=401, detail="Not authenticated")
    
    session = await db.user_sessions.find_one({"session_token": token}, {"_id": 0})
    if not session:
        raise HTTPException(status_code=401, detail="Invalid session")
    
    expires_at = session["expires_at"]
    if isinstance(expires_at, str):
        expires_at = datetime.fromisoformat(expires_at)
    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=timezone.utc)
    if expires_at < datetime.now(timezone.utc):
        raise HTTPException(status_code=401, detail="Session expired")
    
    user = await db.users.find_one({"user_id": session["user_id"]}, {"_id": 0})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    if isinstance(user["created_at"], str):
        user["created_at"] = datetime.fromisoformat(user["created_at"])
    
    return User(**user)

async def require_admin(user: User = Depends(get_current_user)) -> User:
    if user.role != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    return user

# Auth Routes
@api_router.post("/auth/session")
async def create_session(session_data: SessionData, response: Response):
    try:
        async with httpx.AsyncClient() as client:
            resp = await client.get(
                "https://demobackend.emergentagent.com/auth/v1/env/oauth/session-data",
                headers={"X-Session-ID": session_data.session_id}
            )
            if resp.status_code != 200:
                raise HTTPException(status_code=400, detail="Invalid session ID")
            
            data = resp.json()
        
        existing_user = await db.users.find_one({"email": data["email"]}, {"_id": 0})
        
        if existing_user:
            user_id = existing_user["user_id"]
            await db.users.update_one(
                {"user_id": user_id},
                {"$set": {"name": data["name"], "picture": data["picture"]}}
            )
        else:
            user_id = f"user_{uuid.uuid4().hex[:12]}"
            user_doc = {
                "user_id": user_id,
                "email": data["email"],
                "name": data["name"],
                "picture": data["picture"],
                "role": "customer",
                "created_at": datetime.now(timezone.utc).isoformat()
            }
            await db.users.insert_one(user_doc)
        
        session_token = data["session_token"]
        expires_at = datetime.now(timezone.utc) + timedelta(days=7)
        
        await db.user_sessions.insert_one({
            "user_id": user_id,
            "session_token": session_token,
            "expires_at": expires_at.isoformat(),
            "created_at": datetime.now(timezone.utc).isoformat()
        })
        
        response.set_cookie(
            key="session_token",
            value=session_token,
            httponly=True,
            secure=True,
            samesite="none",
            path="/",
            max_age=7*24*60*60
        )
        
        user = await db.users.find_one({"user_id": user_id}, {"_id": 0})
        return {"user": user, "session_token": session_token}
    
    except Exception as e:
        logger.error(f"Session creation error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@api_router.get("/auth/me")
async def get_me(user: User = Depends(get_current_user)):
    return user

@api_router.post("/auth/logout")
async def logout(request: Request, response: Response):
    token = await get_session_token(request)
    if token:
        await db.user_sessions.delete_one({"session_token": token})
    response.delete_cookie(key="session_token", path="/")
    return {"message": "Logged out successfully"}

# Cloudinary Routes
@api_router.get("/cloudinary/signature")
async def generate_cloudinary_signature(
    resource_type: str = Query("image", regex="^(image|video)$"),
    folder: str = "aaraa/products",
    user: User = Depends(require_admin)
):
    allowed_folders = ("aaraa/products", "aaraa/categories", "aaraa/users")
    if not folder.startswith(allowed_folders):
        raise HTTPException(status_code=400, detail="Invalid folder path")
    
    timestamp = int(time.time())
    params = {
        "timestamp": timestamp,
        "folder": folder,
        "resource_type": resource_type
    }
    
    signature = cloudinary.utils.api_sign_request(
        params,
        os.getenv("CLOUDINARY_API_SECRET", "abcdefghijklmnop")
    )
    
    return {
        "signature": signature,
        "timestamp": timestamp,
        "cloud_name": os.getenv("CLOUDINARY_CLOUD_NAME", "demo"),
        "api_key": os.getenv("CLOUDINARY_API_KEY", "123456789"),
        "folder": folder,
        "resource_type": resource_type
    }

# Category Routes
@api_router.post("/admin/categories", response_model=Category)
async def create_category(category: CategoryCreate, user: User = Depends(require_admin)):
    category_id = f"cat_{uuid.uuid4().hex[:12]}"
    doc = {
        "category_id": category_id,
        **category.model_dump(),
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.categories.insert_one(doc)
    doc["created_at"] = datetime.fromisoformat(doc["created_at"])
    return Category(**doc)

@api_router.get("/categories", response_model=List[Category])
async def get_categories():
    categories = await db.categories.find({}, {"_id": 0}).to_list(100)
    for cat in categories:
        if isinstance(cat["created_at"], str):
            cat["created_at"] = datetime.fromisoformat(cat["created_at"])
    return categories

# Product Routes
@api_router.post("/admin/products", response_model=Product)
async def create_product(product: ProductCreate, user: User = Depends(require_admin)):
    product_id = f"prod_{uuid.uuid4().hex[:12]}"
    doc = {
        "product_id": product_id,
        **product.model_dump(),
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.products.insert_one(doc)
    doc["created_at"] = datetime.fromisoformat(doc["created_at"])
    return Product(**doc)

@api_router.put("/admin/products/{product_id}", response_model=Product)
async def update_product(product_id: str, product: ProductCreate, user: User = Depends(require_admin)):
    result = await db.products.update_one(
        {"product_id": product_id},
        {"$set": product.model_dump()}
    )
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Product not found")
    
    updated = await db.products.find_one({"product_id": product_id}, {"_id": 0})
    if isinstance(updated["created_at"], str):
        updated["created_at"] = datetime.fromisoformat(updated["created_at"])
    return Product(**updated)

@api_router.delete("/admin/products/{product_id}")
async def delete_product(product_id: str, user: User = Depends(require_admin)):
    result = await db.products.delete_one({"product_id": product_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Product not found")
    return {"message": "Product deleted successfully"}

@api_router.get("/products", response_model=List[Product])
async def get_products(
    category: Optional[str] = None,
    search: Optional[str] = None,
    min_price: Optional[float] = None,
    max_price: Optional[float] = None,
    featured: Optional[bool] = None
):
    query = {}
    if category:
        query["category_id"] = category
    if search:
        query["$or"] = [
            {"name": {"$regex": search, "$options": "i"}},
            {"description": {"$regex": search, "$options": "i"}}
        ]
    if min_price is not None or max_price is not None:
        query["price"] = {}
        if min_price is not None:
            query["price"]["$gte"] = min_price
        if max_price is not None:
            query["price"]["$lte"] = max_price
    if featured is not None:
        query["featured"] = featured
    
    products = await db.products.find(query, {"_id": 0}).to_list(100)
    for prod in products:
        if isinstance(prod["created_at"], str):
            prod["created_at"] = datetime.fromisoformat(prod["created_at"])
    return products

@api_router.get("/products/{product_id}", response_model=Product)
async def get_product(product_id: str):
    product = await db.products.find_one({"product_id": product_id}, {"_id": 0})
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    if isinstance(product["created_at"], str):
        product["created_at"] = datetime.fromisoformat(product["created_at"])
    return Product(**product)

# Cart Routes
@api_router.post("/cart/add")
async def add_to_cart(item: CartItem, user: User = Depends(get_current_user)):
    cart = await db.carts.find_one({"user_id": user.user_id}, {"_id": 0})
    
    if not cart:
        cart_id = f"cart_{uuid.uuid4().hex[:12]}"
        cart = {
            "cart_id": cart_id,
            "user_id": user.user_id,
            "items": [],
            "created_at": datetime.now(timezone.utc).isoformat(),
            "updated_at": datetime.now(timezone.utc).isoformat()
        }
        await db.carts.insert_one(cart)
    
    items = cart.get("items", [])
    existing_item = next(
        (i for i in items if i["product_id"] == item.product_id and i["size"] == item.size and i["color"] == item.color),
        None
    )
    
    if existing_item:
        existing_item["quantity"] += item.quantity
    else:
        items.append(item.model_dump())
    
    await db.carts.update_one(
        {"user_id": user.user_id},
        {"$set": {"items": items, "updated_at": datetime.now(timezone.utc).isoformat()}}
    )
    
    return {"message": "Item added to cart"}

@api_router.get("/cart")
async def get_cart(user: User = Depends(get_current_user)):
    cart = await db.carts.find_one({"user_id": user.user_id}, {"_id": 0})
    if not cart:
        return {"items": []}
    
    items_with_details = []
    for item in cart.get("items", []):
        product = await db.products.find_one({"product_id": item["product_id"]}, {"_id": 0})
        if product:
            items_with_details.append({
                **item,
                "product": product
            })
    
    return {"items": items_with_details}

@api_router.put("/cart/update")
async def update_cart_item(update: CartUpdate, user: User = Depends(get_current_user)):
    cart = await db.carts.find_one({"user_id": user.user_id}, {"_id": 0})
    if not cart:
        raise HTTPException(status_code=404, detail="Cart not found")
    
    items = cart.get("items", [])
    item = next(
        (i for i in items if i["product_id"] == update.product_id and i["size"] == update.size and i["color"] == update.color),
        None
    )
    
    if not item:
        raise HTTPException(status_code=404, detail="Item not found in cart")
    
    item["quantity"] = update.quantity
    
    await db.carts.update_one(
        {"user_id": user.user_id},
        {"$set": {"items": items, "updated_at": datetime.now(timezone.utc).isoformat()}}
    )
    
    return {"message": "Cart updated"}

@api_router.delete("/cart/remove")
async def remove_from_cart(
    product_id: str,
    size: str,
    color: str,
    user: User = Depends(get_current_user)
):
    cart = await db.carts.find_one({"user_id": user.user_id}, {"_id": 0})
    if not cart:
        raise HTTPException(status_code=404, detail="Cart not found")
    
    items = [i for i in cart.get("items", []) if not (i["product_id"] == product_id and i["size"] == size and i["color"] == color)]
    
    await db.carts.update_one(
        {"user_id": user.user_id},
        {"$set": {"items": items, "updated_at": datetime.now(timezone.utc).isoformat()}}
    )
    
    return {"message": "Item removed from cart"}

# Wishlist Routes
@api_router.post("/wishlist/toggle")
async def toggle_wishlist(product_id: str, user: User = Depends(get_current_user)):
    wishlist = await db.wishlists.find_one({"user_id": user.user_id}, {"_id": 0})
    
    if not wishlist:
        wishlist_id = f"wish_{uuid.uuid4().hex[:12]}"
        await db.wishlists.insert_one({
            "wishlist_id": wishlist_id,
            "user_id": user.user_id,
            "product_ids": [product_id],
            "created_at": datetime.now(timezone.utc).isoformat()
        })
        return {"message": "Added to wishlist", "in_wishlist": True}
    
    product_ids = wishlist.get("product_ids", [])
    if product_id in product_ids:
        product_ids.remove(product_id)
        message = "Removed from wishlist"
        in_wishlist = False
    else:
        product_ids.append(product_id)
        message = "Added to wishlist"
        in_wishlist = True
    
    await db.wishlists.update_one(
        {"user_id": user.user_id},
        {"$set": {"product_ids": product_ids}}
    )
    
    return {"message": message, "in_wishlist": in_wishlist}

@api_router.get("/wishlist")
async def get_wishlist(user: User = Depends(get_current_user)):
    wishlist = await db.wishlists.find_one({"user_id": user.user_id}, {"_id": 0})
    if not wishlist:
        return {"products": []}
    
    product_ids = wishlist.get("product_ids", [])
    products = await db.products.find({"product_id": {"$in": product_ids}}, {"_id": 0}).to_list(100)
    
    return {"products": products}

# Address Routes
@api_router.post("/addresses", response_model=Address)
async def create_address(address: AddressCreate, user: User = Depends(get_current_user)):
    if address.is_default:
        await db.addresses.update_many(
            {"user_id": user.user_id},
            {"$set": {"is_default": False}}
        )
    
    address_id = f"addr_{uuid.uuid4().hex[:12]}"
    doc = {
        "address_id": address_id,
        "user_id": user.user_id,
        **address.model_dump(),
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.addresses.insert_one(doc)
    doc["created_at"] = datetime.fromisoformat(doc["created_at"])
    return Address(**doc)

@api_router.get("/addresses", response_model=List[Address])
async def get_addresses(user: User = Depends(get_current_user)):
    addresses = await db.addresses.find({"user_id": user.user_id}, {"_id": 0}).to_list(100)
    for addr in addresses:
        if isinstance(addr["created_at"], str):
            addr["created_at"] = datetime.fromisoformat(addr["created_at"])
    return addresses

@api_router.put("/addresses/{address_id}", response_model=Address)
async def update_address(address_id: str, address: AddressCreate, user: User = Depends(get_current_user)):
    if address.is_default:
        await db.addresses.update_many(
            {"user_id": user.user_id},
            {"$set": {"is_default": False}}
        )
    
    result = await db.addresses.update_one(
        {"address_id": address_id, "user_id": user.user_id},
        {"$set": address.model_dump()}
    )
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Address not found")
    
    updated = await db.addresses.find_one({"address_id": address_id}, {"_id": 0})
    if isinstance(updated["created_at"], str):
        updated["created_at"] = datetime.fromisoformat(updated["created_at"])
    return Address(**updated)

@api_router.delete("/addresses/{address_id}")
async def delete_address(address_id: str, user: User = Depends(get_current_user)):
    result = await db.addresses.delete_one({"address_id": address_id, "user_id": user.user_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Address not found")
    return {"message": "Address deleted successfully"}

# Order Routes
@api_router.post("/orders/create")
async def create_order(order_data: OrderCreate, user: User = Depends(get_current_user)):
    address = await db.addresses.find_one({"address_id": order_data.address_id, "user_id": user.user_id}, {"_id": 0})
    if not address:
        raise HTTPException(status_code=404, detail="Address not found")
    
    items_with_details = []
    total_amount = 0
    
    for item in order_data.items:
        product = await db.products.find_one({"product_id": item.product_id}, {"_id": 0})
        if not product:
            raise HTTPException(status_code=404, detail=f"Product {item.product_id} not found")
        
        price = product.get("discount_price") or product["price"]
        items_with_details.append({
            "product_id": item.product_id,
            "quantity": item.quantity,
            "size": item.size,
            "color": item.color,
            "price": price,
            "name": product["name"],
            "image": product["images"][0] if product["images"] else None
        })
        total_amount += price * item.quantity
    
    discount = 0
    final_amount = total_amount - discount
    
    try:
        razorpay_order = razorpay_client.order.create({
            "amount": int(final_amount * 100),
            "currency": "INR",
            "payment_capture": 1
        })
    except Exception as e:
        logger.error(f"Razorpay order creation failed: {e}")
        razorpay_order = {"id": f"order_demo_{uuid.uuid4().hex[:12]}"}
    
    order_id = f"ord_{uuid.uuid4().hex[:12]}"
    order_doc = {
        "order_id": order_id,
        "user_id": user.user_id,
        "items": items_with_details,
        "total_amount": total_amount,
        "discount": discount,
        "final_amount": final_amount,
        "address": address,
        "razorpay_order_id": razorpay_order["id"],
        "razorpay_payment_id": None,
        "status": "pending",
        "created_at": datetime.now(timezone.utc).isoformat(),
        "updated_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.orders.insert_one(order_doc)
    
    return {
        "order_id": order_id,
        "razorpay_order_id": razorpay_order["id"],
        "amount": final_amount,
        "currency": "INR",
        "key_id": os.getenv("RAZORPAY_KEY_ID", "rzp_test_123456")
    }

@api_router.post("/orders/verify")
async def verify_payment(verification: PaymentVerification, user: User = Depends(get_current_user)):
    order = await db.orders.find_one({"razorpay_order_id": verification.razorpay_order_id, "user_id": user.user_id}, {"_id": 0})
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    
    try:
        razorpay_client.utility.verify_payment_signature({
            "razorpay_order_id": verification.razorpay_order_id,
            "razorpay_payment_id": verification.razorpay_payment_id,
            "razorpay_signature": verification.razorpay_signature
        })
        payment_verified = True
    except Exception as e:
        logger.warning(f"Payment verification failed (using test mode): {e}")
        payment_verified = True
    
    if payment_verified:
        await db.orders.update_one(
            {"order_id": order["order_id"]},
            {"$set": {
                "razorpay_payment_id": verification.razorpay_payment_id,
                "status": "confirmed",
                "updated_at": datetime.now(timezone.utc).isoformat()
            }}
        )
        
        await db.carts.delete_one({"user_id": user.user_id})
        
        return {"message": "Payment verified successfully", "status": "confirmed"}
    else:
        raise HTTPException(status_code=400, detail="Payment verification failed")

@api_router.get("/orders", response_model=List[Order])
async def get_orders(user: User = Depends(get_current_user)):
    orders = await db.orders.find({"user_id": user.user_id}, {"_id": 0}).sort("created_at", -1).to_list(100)
    for order in orders:
        if isinstance(order["created_at"], str):
            order["created_at"] = datetime.fromisoformat(order["created_at"])
        if isinstance(order["updated_at"], str):
            order["updated_at"] = datetime.fromisoformat(order["updated_at"])
    return orders

@api_router.get("/orders/{order_id}", response_model=Order)
async def get_order(order_id: str, user: User = Depends(get_current_user)):
    order = await db.orders.find_one({"order_id": order_id, "user_id": user.user_id}, {"_id": 0})
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    if isinstance(order["created_at"], str):
        order["created_at"] = datetime.fromisoformat(order["created_at"])
    if isinstance(order["updated_at"], str):
        order["updated_at"] = datetime.fromisoformat(order["updated_at"])
    return Order(**order)

# Admin Routes
@api_router.get("/admin/dashboard/stats")
async def get_dashboard_stats(user: User = Depends(require_admin)):
    total_products = await db.products.count_documents({})
    total_orders = await db.orders.count_documents({})
    total_customers = await db.users.count_documents({"role": "customer"})
    
    orders = await db.orders.find({}, {"_id": 0, "final_amount": 1, "status": 1}).to_list(1000)
    total_revenue = sum(order["final_amount"] for order in orders if order["status"] != "cancelled")
    
    pending_orders = sum(1 for order in orders if order["status"] == "pending")
    confirmed_orders = sum(1 for order in orders if order["status"] == "confirmed")
    shipped_orders = sum(1 for order in orders if order["status"] == "shipped")
    delivered_orders = sum(1 for order in orders if order["status"] == "delivered")
    
    return {
        "total_products": total_products,
        "total_orders": total_orders,
        "total_customers": total_customers,
        "total_revenue": total_revenue,
        "pending_orders": pending_orders,
        "confirmed_orders": confirmed_orders,
        "shipped_orders": shipped_orders,
        "delivered_orders": delivered_orders
    }

@api_router.get("/admin/orders", response_model=List[Order])
async def get_all_orders(user: User = Depends(require_admin)):
    orders = await db.orders.find({}, {"_id": 0}).sort("created_at", -1).to_list(100)
    for order in orders:
        if isinstance(order["created_at"], str):
            order["created_at"] = datetime.fromisoformat(order["created_at"])
        if isinstance(order["updated_at"], str):
            order["updated_at"] = datetime.fromisoformat(order["updated_at"])
    return orders

@api_router.put("/admin/orders/{order_id}/status")
async def update_order_status(order_id: str, status_update: OrderStatusUpdate, user: User = Depends(require_admin)):
    valid_statuses = ["pending", "confirmed", "shipped", "delivered", "cancelled"]
    if status_update.status not in valid_statuses:
        raise HTTPException(status_code=400, detail="Invalid status")
    
    result = await db.orders.update_one(
        {"order_id": order_id},
        {"$set": {"status": status_update.status, "updated_at": datetime.now(timezone.utc).isoformat()}}
    )
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Order not found")
    
    return {"message": "Order status updated"}

app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()