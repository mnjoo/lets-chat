import React, { useState, useEffect } from 'react';
import SplashPage from './SplashPage';  // Your splash page component
import LoginPage from './LoginPage';    // Your login page component
import ChannelPage from './ChannelPage';
import Profile from './Profile';

const Router = () => {
  const [currentPage, setCurrentPage] = useState("");
  const [selectedThread, setSelectedThread] = useState(null); // Manage thread state


  const apiKey = localStorage.getItem('mnjoo_api_key');
//   console.log("API Key:", apiKey);
  const path = window.location.pathname;

  useEffect(() => {
    routeToPage(path);
  }, [path]);

  const routeToPage = (path) => {
    console.log("Routing to", path);

    if (window.location.pathname !== path) {
        window.history.pushState({}, "", path);
    }

    if (path === "/") {
      console.log("Showing splash page");
      setCurrentPage("splash");
    } else if (path === "/login") {
      if (apiKey) {
        setCurrentPage("/login");
        // window.history.pushState({}, "", "/");
      } 
      else {
        setCurrentPage("login");
      }
    } 
    else if (path.startsWith("/channel/")) {
        if (apiKey) {
            const threadMatch = path.match(/\/channel\/([^/]+)\/threads\/([^/]+)/);
            if (threadMatch) {
                const [, channelId, messageId] = threadMatch;
                setCurrentPage("channel");
                setSelectedThread({ channelId, messageId }); // Pass thread info
                console.log("router selectedThread:", selectedThread);

            } else {
                setCurrentPage("channel");
                setSelectedThread(null); // Clear thread state when no thread is selected
            }
        }
        else {
            setCurrentPage("login")
        }
    } else if (path === "/profile") {
        if (apiKey) {
            setCurrentPage("profile")
        }
        else {
            setCurrentPage("login")
        }
    }
    
    
  };

  // Listen for changes in the browser history
  useEffect(() => {
    const handlePopState = () => {
      routeToPage(window.location.pathname);
    };

    window.addEventListener("popstate", handlePopState);

    return () => {
      window.removeEventListener("popstate", handlePopState);
    };
  }, []);

  return (
    <div>
      {(currentPage === "splash" || currentPage == "channel" )&& <SplashPage routeToPage={routeToPage} selectedThread={selectedThread} />}
      {currentPage === "login" && <LoginPage />}
      {/* {currentPage === "channel" && <ChannelPage />} */}
      {currentPage === "profile" && <Profile routeToPage={routeToPage} />}
    </div>
  );
};

export default Router;
