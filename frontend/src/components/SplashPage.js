import React, { useState, useEffect, use } from 'react';
import Channels from './Channels';

const SplashPage = ({ routeToPage, selectedThread }) => {
    console.log("selectedThread:", selectedThread);
    const [apiKey, setApiKey] = useState(localStorage.getItem("mnjoo_api_key"));

    console.log("API Key:", apiKey);

    useEffect(() => {
        const handleStorageChange = () => {
          setApiKey(localStorage.getItem("mnjoo_api_key"));
        };
    
        window.addEventListener("storage", handleStorageChange);
        return () => window.removeEventListener("storage", handleStorageChange);
      }, []);

    const handleLoginRedirect = () => {
        routeToPage("/login");
      };
    const handleLogout = () => {
        console.log("Logging out...");
        localStorage.removeItem("mnjoo_api_key");
        setApiKey(null); // update state to reflect log out
        routeToPage("/");
      };
    
      const handleProfileRedirect = () => {
        routeToPage("/profile");
      };

    return (
      <div>
          <h1>Let's chat!</h1>
          {apiKey ? (
            <div>
            <button onClick={handleProfileRedirect}>Profile</button>
            <button onClick={handleLogout}>Log out</button>
              <Channels routeToPage={routeToPage} selectedThread={selectedThread} />
            </div>
          ) : (
            // if there's no apiKey, show the login redirect button
            <button onClick={handleLoginRedirect}>Go to Login</button>
          )}

            
      </div>
  );
}

export default SplashPage;
