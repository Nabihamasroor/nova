# test_supabase.py
from supabase_client import supabase

# Test insert
result = supabase.table("audits").insert({
    "url": "https://test.com",
    "status": "running"
}).execute()

print("Insert result:", result)

# Test select
data = supabase.table("audits").select("*").execute()
print("All audits:", data)