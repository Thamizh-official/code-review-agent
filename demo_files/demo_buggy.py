import os
import sys
import sqlite3
import hashlib

# Global counter
counter = 0

def get_user_data(username):
    # BUG: SQL Injection vulnerability - direct string concatenation
    conn = sqlite3.connect('users.db')
    cursor = conn.cursor()
    query = "SELECT * FROM users WHERE username = '" + username + "'"
    cursor.execute(query)
    
    # BUG: Resource Leak - Connection and cursor are never closed
    return cursor.fetchall()

def hash_password(password):
    # BUG: Vulnerability - Using weak MD5 algorithm for hashing password
    m = hashlib.md5()
    m.update(password.encode('utf-8'))
    return m.hexdigest()

def calculate_ratio(total, count):
    # BUG: Logical Bug - Division by zero error is unhandled
    ratio = total / count
    return ratio

def process_file(filepath):
    # BUG: Resource Leak - File opened without 'with' statement and might throw exception, leaving file handle open
    f = open(filepath, 'r')
    data = f.read()
    # do something with data
    f.close()
    return data

# Dummy driver code
if __name__ == "__main__":
    print("User Data:", get_user_data("admin"))
    print("MD5 Hash:", hash_password("secret123"))
    print("Ratio:", calculate_ratio(10, 0))
