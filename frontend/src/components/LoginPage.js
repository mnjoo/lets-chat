import React, { useState } from 'react';

const LoginPage = () => {
  const [userData, setUserData] = useState({ username: '', password: '' });
  const [message, setMessage] = useState('');
  const apiKey = localStorage.getItem('mnjoo_api_key');

  const handleHomeButtonClick = () => {
    window.history.pushState({}, '', '/');
    window.dispatchEvent(new Event('popstate'));
  }

  const handleLoginButtonClick = async () => {
    try {
      const response = await fetch('http://127.0.0.1:5000/api/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(userData),
      });

      const data = await response.json();
      if (response.ok) {
        localStorage.setItem('mnjoo_api_key', data.api_key);
        localStorage.setItem('username', userData.username);
        setMessage('User logged in successfully!');
      } else {
        setMessage(`Error: ${data.error}`);
      }
    } catch (error) {
      setMessage('Failed to log in user. Please try again.');
    }
  };

  const handleSignupButtonClick = async () => {
    try {
      const response = await fetch('http://127.0.0.1:5000/signup', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(userData),
      });

      const data = await response.json();
      if (response.ok) {
        setMessage('User added successfully!');
      } else {
        setMessage(`Error: ${data.message}`);
      }
    } catch (error) {
      setMessage('Failed to add user. Please try again.');
    }
  };

  return (
    <div>
      <input
        type="text"
        placeholder="Name"
        value={userData.name}
        onChange={(e) => setUserData({ ...userData, username: e.target.value })}
      />
      <input
        type="password"
        placeholder="Password"
        value={userData.password}
        onChange={(e) => setUserData({ ...userData, password: e.target.value })}
      />
      <button onClick={handleLoginButtonClick}>Log in</button>
      <button onClick={handleSignupButtonClick}>Sign up</button>
      {message && <p>{message}</p>}
      {apiKey && <button onClick={handleHomeButtonClick}>Home</button>}
    </div>
);
};

export default LoginPage;
