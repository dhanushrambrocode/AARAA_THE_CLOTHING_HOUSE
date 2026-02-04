#!/usr/bin/env python3
"""
Seed initial data for AARAA - The Clothing House
"""
import asyncio
import os
import sys
from datetime import datetime, timezone
from pathlib import Path

# Add parent directory to path
sys.path.insert(0, str(Path(__file__).parent.parent))

from motor.motor_asyncio import AsyncIOMotorClient
from dotenv import load_dotenv

# Load environment
load_dotenv(Path(__file__).parent.parent / 'backend' / '.env')

async def seed_data():
    # Connect to MongoDB
    mongo_url = os.environ['MONGO_URL']
    client = AsyncIOMotorClient(mongo_url)
    db = client[os.environ['DB_NAME']]
    
    print("🌱 Seeding data for AARAA - The Clothing House...")
    
    # Seed Categories
    categories = [
        {
            "category_id": "cat_women",
            "name": "Women",
            "slug": "women",
            "description": "Elegant and modern fashion for women",
            "image_url": "https://images.unsplash.com/photo-1768825210694-85b9ccef2260?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjY2NjV8MHwxfHNlYXJjaHwzfHxtaW5pbWFsaXN0JTIwZmFzaGlvbiUyMG1vZGVsJTIwc3R1ZGlvfGVufDB8fHx8MTc3MDE4OTc4OHww&ixlib=rb-4.1.0&q=85",
            "created_at": datetime.now(timezone.utc).isoformat()
        },
        {
            "category_id": "cat_men",
            "name": "Men",
            "slug": "men",
            "description": "Sophisticated style for the modern man",
            "image_url": "https://images.unsplash.com/photo-1764698072685-f01c10bd2dca?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NDQ2MzR8MHwxfHNlYXJjaHwzfHxtZW4lMjBmYXNoaW9uJTIwbWluaW1hbGlzdCUyMHN0dWRpbyUyMHBvcnRyYWl0fGVufDB8fHx8MTc3MDE4OTgxMHww&ixlib=rb-4.1.0&q=85",
            "created_at": datetime.now(timezone.utc).isoformat()
        },
        {
            "category_id": "cat_accessories",
            "name": "Accessories",
            "slug": "accessories",
            "description": "Complete your look with our curated accessories",
            "image_url": "https://images.unsplash.com/photo-1585488433921-f2ce041b2d64?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjY2NjV8MHwxfHNlYXJjaHwxfHxsdXh1cnklMjBoYW5kYmFnJTIwbWluaW1hbGlzdCUyMHByb2R1Y3QlMjBzaG90fGVufDB8fHx8MTc3MDE4OTgxNXww&ixlib=rb-4.1.0&q=85",
            "created_at": datetime.now(timezone.utc).isoformat()
        }
    ]
    
    existing_categories = await db.categories.count_documents({})
    if existing_categories == 0:
        await db.categories.insert_many(categories)
        print(f"✅ Created {len(categories)} categories")
    else:
        print(f"⏭️  Categories already exist ({existing_categories} found)")
    
    # Seed Sample Products
    products = [
        {
            "product_id": "prod_sample_001",
            "name": "Classic White Shirt",
            "description": "Timeless elegance meets modern comfort. Made from premium cotton with a tailored fit.",
            "price": 2999,
            "discount_price": 2499,
            "sizes": ["S", "M", "L", "XL"],
            "colors": ["White", "Black", "Blue"],
            "stock": 50,
            "category_id": "cat_women",
            "images": [
                "https://images.unsplash.com/photo-1762395271659-9465152c7e72?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjY2NjV8MHwxfHNlYXJjaHwxfHxtaW5pbWFsaXN0JTIwZmFzaGlvbiUyMG1vZGVsJTIwc3R1ZGlvfGVufDB8fHx8MTc3MDE4OTc4OHww&ixlib=rb-4.1.0&q=85"
            ],
            "featured": True,
            "created_at": datetime.now(timezone.utc).isoformat()
        },
        {
            "product_id": "prod_sample_002",
            "name": "Elegant Black Dress",
            "description": "Perfect for any occasion. Sophisticated design with premium fabric and comfortable fit.",
            "price": 4999,
            "discount_price": 3999,
            "sizes": ["S", "M", "L", "XL"],
            "colors": ["Black", "Navy"],
            "stock": 30,
            "category_id": "cat_women",
            "images": [
                "https://images.unsplash.com/photo-1762509547577-76aa7cf87c62?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjY2NjV8MHwxfHNlYXJjaHwyfHxtaW5pbWFsaXN0JTIwZmFzaGlvbiUyMG1vZGVsJTIwc3R1ZGlvfGVufDB8fHx8MTc3MDE4OTc4OHww&ixlib=rb-4.1.0&q=85"
            ],
            "featured": True,
            "created_at": datetime.now(timezone.utc).isoformat()
        },
        {
            "product_id": "prod_sample_003",
            "name": "Men's Casual Blazer",
            "description": "Versatile and stylish. Perfect for work or casual outings with premium tailoring.",
            "price": 5999,
            "discount_price": None,
            "sizes": ["M", "L", "XL", "XXL"],
            "colors": ["Navy", "Charcoal", "Black"],
            "stock": 25,
            "category_id": "cat_men",
            "images": [
                "https://images.unsplash.com/photo-1764698072685-f01c10bd2dca?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NDQ2MzR8MHwxfHNlYXJjaHwzfHxtZW4lMjBmYXNoaW9uJTIwbWluaW1hbGlzdCUyMHN0dWRpbyUyMHBvcnRyYWl0fGVufDB8fHx8MTc3MDE4OTgxMHww&ixlib=rb-4.1.0&q=85"
            ],
            "featured": True,
            "created_at": datetime.now(timezone.utc).isoformat()
        },
        {
            "product_id": "prod_sample_004",
            "name": "Leather Handbag",
            "description": "Premium leather craftsmanship. Spacious and elegant design for everyday use.",
            "price": 7999,
            "discount_price": 6999,
            "sizes": ["One Size"],
            "colors": ["Brown", "Black", "Tan"],
            "stock": 15,
            "category_id": "cat_accessories",
            "images": [
                "https://images.unsplash.com/photo-1585488433921-f2ce041b2d64?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjY2NjV8MHwxfHNlYXJjaHwxfHxsdXh1cnklMjBoYW5kYmFnJTIwbWluaW1hbGlzdCUyMHByb2R1Y3QlMjBzaG90fGVufDB8fHx8MTc3MDE4OTgxNXww&ixlib=rb-4.1.0&q=85"
            ],
            "featured": True,
            "created_at": datetime.now(timezone.utc).isoformat()
        }
    ]
    
    existing_products = await db.products.count_documents({})
    if existing_products == 0:
        await db.products.insert_many(products)
        print(f"✅ Created {len(products)} sample products")
    else:
        print(f"⏭️  Products already exist ({existing_products} found)")
    
    # Create admin user (for testing)
    admin_user = {
        "user_id": "user_admin_001",
        "email": "admin@aaraa.com",
        "name": "AARAA Admin",
        "picture": None,
        "role": "admin",
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    existing_admin = await db.users.find_one({"email": "admin@aaraa.com"})
    if not existing_admin:
        await db.users.insert_one(admin_user)
        print("✅ Created admin user (email: admin@aaraa.com)")
        print("   Note: Admin access via Google OAuth - first login will create/update user")
    else:
        print("⏭️  Admin user already exists")
    
    print("\n✨ Seeding complete!")
    print("\n📝 Next Steps:")
    print("   1. Visit the app and login with Google OAuth")
    print("   2. To make a user admin, update their role in MongoDB:")
    print("      db.users.updateOne({email: 'your@email.com'}, {$set: {role: 'admin'}})")
    
    client.close()

if __name__ == "__main__":
    asyncio.run(seed_data())
