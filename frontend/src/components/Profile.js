import React, { useState, useEffect } from 'react';

const Profile = ({routeToPage}) => {
    const apiKey = localStorage.getItem("mnjoo_api_key");
    const [user, setUser] = useState({});
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");
    const [message, setMessage] = useState("");

    useEffect(() => {
        const fetchUser = async () => {
            try {
                const response = await fetch('http://127.0.0.1:5000/profile', {
                    method: 'GET',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': apiKey,
                    },
                });
                const data = await response.json();

                setUser(data);
            }
            catch (error) {
                setError('Failed to fetch user data');
            }
            finally {
                setLoading(false);
            }
        }
        fetchUser();
    }, [apiKey]);

    const handleUpdateUsername = async (e) => {
        e.preventDefault();
        try {
            const response = await fetch('http://127.0.0.1:5000/profile', {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': apiKey,
                },
                body: JSON.stringify({ username: username }),
            });
            if (response.ok) {
                setMessage('Username updated successfully!');
            }
        }
        catch (error) {
            setError('Failed to update username');
        }
    }

    const handleUpdatePassword = async (e) => {
        e.preventDefault();
        try {
            const response = await fetch('http://127.0.0.1:5000/profile', {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': apiKey,
                },
                body: JSON.stringify({ password: password }),
            });
            if (response.ok) {
                setMessage('Password updated successfully!');
            }
        }
        catch (error) {
            setError('Failed to update password');
        }
    }

    return (
        <div>
            <button onClick={() => routeToPage("/")}>Back to Home</button>
            {loading ? (
                <p>Loading...</p>
            ) : error ? (
                <p>{error}</p>
            ) : (
                <div>
                    <h3>Username: {user.username}</h3>
                    {message && <p style={{ color: "green" }}>{message}</p>}
                    {error && <p style={{ color: "red" }}>{error}</p>}

                    <form onSubmit={handleUpdateUsername}>
                        <h3>Update Username</h3>
                        <input
                        type="text"
                        placeholder="New Username"
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        required
                        />
                        <button type="submit">Update Username</button>
                    </form>
                    <form onSubmit={handleUpdatePassword}>
                        <h3>Update Password</h3>
                        <input
                        type="password"
                        placeholder="New Password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                        />
                        <button type="submit">Update Password</button>
                    </form>

                </div>
            )}
        </div>
    )

}

export default Profile;