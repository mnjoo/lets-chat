import sqlite3
import string
import random
import os
from flask import *
from flask_cors import CORS, cross_origin  # Import flask-cors


app = Flask(__name__, static_folder='build', static_url_path='/')
app.config['SEND_FILE_MAX_AGE_DEFAULT'] = 0
CORS(app,  allow_headers=["Content-Type", "Authorization"])#, origins="http://localhost:3000/*")
# CORS configuration to allow Authorization header
# cors = CORS(app, resources={
#     r"/*": {
#         "origins": "*",
#         "allow_headers": ["Content-Type", "Authorization"],
#         "methods": ["GET", "POST", "OPTIONS"]
#     }
# })

def get_db():
    db = getattr(g, '_database', None)

    if db is None:
        db = g._database = sqlite3.connect('db.sqlite3')
        db.row_factory = sqlite3.Row
        setattr(g, '_database', db)
    return db


def query_db(query, args=(), one=False):
    db = get_db()
    cursor = db.execute(query, args)
    rows = cursor.fetchall()
    db.commit()
    cursor.close()
    if rows:
        if one: 
            return rows[0]
        return rows
    return None
    
def new_user():
    username = "Unnamed User #" + ''.join(random.choices(string.digits, k=6))
    password = ''.join(random.choices(string.ascii_lowercase + string.digits, k=10))
    api_key = ''.join(random.choices(string.ascii_lowercase + string.digits, k=40))
    u = query_db('insert into users (username, password, api_key) ' + 
        'values (?, ?, ?) returning id, username, password, api_key',
        (username, password, api_key),
        one=True)
    return u


@app.route('/')
def index():
    # time.sleep(4)
    # print("INDEX", flush=True)
    # return app.send_static_file('index.html')
    return "hello"

@app.route('/channels', methods=['OPTIONS'])
@app.route('/signup', methods=['OPTIONS'])
def handle_options():
    print("OPTIONS", flush=True)
    response = make_response()
    response.headers['Access-Control-Allow-Origin'] = 'http://localhost:3000'
    response.headers['Access-Control-Allow-Methods'] = 'POST, OPTIONS'
    response.headers['Access-Control-Allow-Headers'] = 'Content-Type, Authorization'
    return response

@app.route('/signup', methods=['POST'])
@cross_origin()
def signup():
    print("SIGNUP", flush=True)
    data = request.get_json()
    username = data.get('username')
    password = data.get('password')
    api_key = ''.join(random.choices(string.ascii_lowercase + string.digits, k=40))
    print(username, password)
    if not username or not password:
        return jsonify({"message": "Username and password are required"}), 400

    # Check if the username already exists in the database
    existing_user = query_db('SELECT * FROM users WHERE username = ?', (username,), one=True)

    if existing_user:
        return jsonify({"message": "Username already exists"}), 400

    # Hash the password before storing it in the database

    # Create a new user object
    print(username, password, api_key)
    query_db('INSERT INTO users (username, password, api_key) VALUES (?, ?, ?)', [username, password, api_key])

    # Create a new user_channel_status object for each channel
    user_id = query_db('SELECT id FROM users WHERE username = ?', (username,), one=True)['id']

    channels = query_db('SELECT * FROM channels')
    for channel in channels:
        channel_id = channel['id']
        message_count = query_db(
            'SELECT COUNT(*) AS message_count FROM messages WHERE channel_id = ?',
            (channel_id,),
            one=True
        )['message_count']
        print(user_id, channel_id, message_count)
        query_db(
            'INSERT INTO user_channel_status (user_id, channel_id, unread_count) VALUES (?, ?, ?)',
            (user_id, channel_id, message_count)
        )

    return jsonify({"message": "User created successfully!"}), 201


@app.route('/api/login', methods=['POST'])
def login():
    print("LOGIN", flush=True)
    data = request.get_json()
    username = data.get('username')
    password = data.get('password')
    print(username, password)
    user = query_db('SELECT * FROM users WHERE username = ? AND password = ?', (username, password), one=True)
    if user:
        return jsonify(api_key=user['api_key']), 200
    return jsonify(error="Invalid username or password"), 401

if __name__ == '__main__':
    app.run(debug=True)


@app.route('/channels', methods=['GET'])
# @cross_origin(origins="http://localhost:3000")
def get_channels():
    print("GET_CHANNELS", flush=True)
    api_key = request.headers.get('Authorization')
    print(api_key)
    user = query_db('SELECT * FROM users WHERE api_key = ?', (api_key,), one=True)
    if not user:
        return jsonify(error="Invalid API key"), 401
    
    user_id = user['id']

    rows = query_db('''
        SELECT 
            c.id AS id,
            c.name AS name,
            IFNULL(ucs.unread_count, 0) AS unread_count
        FROM channels c
        LEFT JOIN user_channel_status ucs 
            ON c.id = ucs.channel_id AND ucs.user_id = ?
    ''', (user_id,))
    channels = [dict(row) for row in rows] if rows else []  # Handle empty results
    print(channels)
    return jsonify(channels=channels), 200

@app.route('/channels/new', methods=['POST'])
def create_channel():
    print("CREATE_CHANNEL", flush=True)
    api_key = request.headers.get('Authorization')
    user = query_db('SELECT * FROM users WHERE api_key = ?', (api_key,), one=True)
    print(api_key)
    print(user)
    if not user:
        return jsonify(error="Invalid API key"), 401
    name = request.get_json()
    print(name)
    # name = data.get('name')
    if not name:
        return jsonify(error="Channel name is required"), 400
    existing_channel = query_db('SELECT * FROM channels WHERE name = ?', (name,), one=True)
    if existing_channel:
        return jsonify(error="Channel already exists"), 400
    query_db('INSERT INTO channels (name) VALUES (?)', (name,))
    query_db('INSERT INTO user_channel_status (user_id, channel_id, unread_count) SELECT id, (SELECT MAX(id) FROM channels), 0 FROM users')
    return jsonify(message="Channel created successfully"), 201

@app.route('/channels/<int:channel_id>', methods=['GET', 'POST'])
def get_channel(channel_id):
    print("GET_CHANNEL!", flush=True)
    # Extract the API key from the request headers
    api_key = request.headers.get('Authorization')
    
    # Authenticate the user using the API key
    user = query_db('SELECT * FROM users WHERE api_key = ?', (api_key,), one=True)
    if not user:
        return jsonify(error="Invalid API key"), 401

    # Fetch the channel by its ID to ensure it exists
    channel = query_db('SELECT * FROM channels WHERE id = ?', (channel_id,), one=True)
    if not channel:
        return jsonify(error="Channel not found"), 404
    if request.method == 'GET':
        # Fetch messages associated with the channel
        rows = query_db('SELECT * FROM messages WHERE channel_id = ? AND replies_to IS NULL ORDER BY timestamp ASC', (channel_id,))
        messages = [dict(row) for row in rows] if rows else []
        query_db('UPDATE user_channel_status SET unread_count = 0 WHERE user_id = ? AND channel_id = ?', (user['id'], channel_id))
        # Format the response
        return jsonify({
            "channel": {"id": channel["id"], "name": channel["name"]},
            "messages": messages
        }), 200

    elif request.method == 'POST':
        # Create a new message
        print("POST_MESSAGE", flush=True)
        data = request.get_json()
        content = data.get('content')
        user_id = user['id']
        username = user['username']
        if not content:
            return jsonify(error="Message content is required"), 400
        query_db('INSERT INTO messages (channel_id, user_id, username, content) VALUES (?, ?, ?, ?)', (channel_id, user_id, username, content))
        query_db('UPDATE user_channel_status SET unread_count = unread_count + 1 WHERE user_id != ? AND channel_id = ?', (user_id, channel_id))
        unread_count_row = query_db(
            'SELECT unread_count FROM user_channel_status WHERE user_id = ? AND channel_id = ?', 
            (user_id, channel_id), 
            one=True
        )
        unread_count = unread_count_row['unread_count'] if unread_count_row else 0        
        print("message added", unread_count, flush=True)
        return jsonify(message={
            'content': content,
            'user_id': user['id'],
        }), 201
    
@app.route('/channels/<int:channel_id>/threads/<int:message_id>', methods=['GET', 'POST'])
def get_thread(channel_id, message_id):
    print("GET_THREAD", flush=True)
    api_key = request.headers.get('Authorization')
    if not api_key:
        return jsonify(error="API key is required"), 401
    if request.method == 'GET':
        rows = query_db('SELECT * FROM messages WHERE replies_to = ? ORDER BY timestamp ASC', (message_id,))
        # print("replies to", message_id, rows, flush=True)
        replies = [dict(row) for row in rows] if rows else []
        print("replies to", message_id, replies, flush=True)
        return jsonify(replies=replies), 200
    elif request.method == 'POST':
        data = request.get_json()
        content = data.get('content')
        if not content:
            return jsonify(error="Message content is required"), 400
        user = query_db('SELECT * FROM users WHERE api_key = ?', (api_key,), one=True)
        if not user:
            return jsonify(error="Invalid API key"), 401
        user_id = user['id']
        username = user['username']
        query_db('INSERT INTO messages (channel_id, user_id, username, content, replies_to) VALUES (?, ?, ?, ?, ?)', (channel_id, user_id, username, content, message_id))
        print("reply added to", message_id, flush=True)
        query_db('UPDATE messages SET reply_count = reply_count + 1 WHERE id = ?', (message_id,))
        print("reply count updated", flush=True)
        return jsonify(message="Reply added successfully"), 201

@app.route('/profile', methods=['GET', 'PUT'])
def get_profile():
    print("GET_PROFILE", flush=True)
    api_key = request.headers.get('Authorization')
    if request.method == 'GET':
        row = query_db('SELECT * FROM users WHERE api_key = ?', (api_key,), one=True)
        if not row:
            return jsonify(error="Invalid API key"), 401
        user = dict(row)
        return jsonify(user), 200
    elif request.method == 'PUT':
        data = request.get_json()
        username = data.get('username')
        password = data.get('password')
        if not username and not password:
            return jsonify(error="Username or password are required"), 400
        if not username:
            query_db('UPDATE users SET password = ? WHERE api_key = ?', (password, api_key))
        if not password:
            query_db('UPDATE users SET username = ? WHERE api_key = ?', (username, api_key))
        return jsonify(message="Profile updated successfully"), 200
        

@app.route('/channels/<int:channel_id>/messages/<int:message_id>/reactions', methods=['POST', 'GET'])
def add_reaction(channel_id, message_id):
    api_key = request.headers.get('Authorization')

    if request.method == 'POST':
        print("ADD_REACTION", flush=True)
        user_id = query_db('SELECT * FROM users WHERE api_key = ?', (api_key,), one=True)['id']
        emoji = request.get_json().get('emoji')
        if not emoji:
            return jsonify(error="Emoji is required"), 400
        query_db('INSERT INTO reactions (message_id, user_id, emoji) VALUES (?, ?, ?)', (message_id, user_id, emoji))
        reaction_rows = query_db('SELECT * FROM reactions WHERE message_id = ?', (message_id,))
        reactions = {}
        for row in reaction_rows:
                emoji = row['emoji']
                user_id = row['user_id']
                username = query_db('SELECT username FROM users WHERE id = ?', (user_id,), one=True)['username']
                if emoji not in reactions:
                    reactions[emoji] = []
                if username not in reactions[emoji]:
                    reactions[emoji].append(username)    
        print(reactions)
        return jsonify(message="Reaction added successfully", reactions=reactions), 201
    if request.method == 'GET':
        print("GET_REACTIONS", flush=True)
        reaction_rows = query_db('SELECT * FROM reactions WHERE message_id = ?', (message_id,))
        reactions = {}
        if not reaction_rows:
            return jsonify(reactions=reactions), 200
        for row in reaction_rows:
            emoji = row['emoji']
            user_id = row['user_id']
            username = query_db('SELECT username FROM users WHERE id = ?', (user_id,), one=True)['username']
            if emoji not in reactions:
                reactions[emoji] = []
            reactions[emoji].append(username)
        print(reactions)
        return jsonify(reactions=reactions), 200
