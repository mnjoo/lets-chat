import React, { useState, useEffect, use } from 'react';
import Reactions from './Reactions';

const ChannelPage = ({routeToPage, selectedThread}) => {  
    const [isNarrowScreen, setIsNarrowScreen] = useState(false);

    useEffect(() => {
    const mediaQuery = window.matchMedia("(max-width: 768px)"); // Adjust width as needed
    setIsNarrowScreen(mediaQuery.matches);

    const handleResize = () => setIsNarrowScreen(mediaQuery.matches);
    mediaQuery.addEventListener("change", handleResize);

    return () => mediaQuery.removeEventListener("change", handleResize);
    }, []);


    const apiKey = localStorage.getItem("mnjoo_api_key");
    // const channelId = window.location.pathname.split("/channel/")[1];
    const url = window.location.pathname;
    const match = url.match(/\/channel\/(\d+)/); // Matches "/channel/{number}"
    const channelId = match ? match[1] : null;
    const [messages, setMessages] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [newMessage, setNewMessage] = useState("");
    const [threadVisible, setThreadVisible] = useState(false);
    const [threadReplies, setThreadReplies] = useState([]);
    const [selectedMessage, setSelectedMessage] = useState(null);
    const imageRegex = /(https?:\/\/.*\.(?:png|jpg|jpeg|gif|bmp|webp))/i;
    const emojis = ['👍', '❤️', '😂', '😮', '😢', '😡'];


    useEffect(() => {
        const fetchMessages = async () => {
          try {
            const response = await fetch(`http://127.0.0.1:5000/channels/${channelId}`, {
              method: "GET",
              headers: {
                "Content-Type": "application/json",
                Authorization: apiKey,
              },
            });
            if (!response.ok) {
              throw new Error("Failed to fetch messages");
            }

            const data = await response.json();
            if (!data.messages) {
                console.log("No messages :(");
                setMessages([]);
            }
            else {
                setMessages(data.messages);
            }
          } 
            catch (error) {
                setError("Failed to fetch messages :(");
            }
          finally {
            setLoading(false);
          }
        };
    
        fetchMessages();
            // Fetch messages every 100ms
        const intervalId = setInterval(fetchMessages, 500);
       

        // Cleanup interval on component unmount
        return () => {clearInterval(intervalId)};

       
      }, [channelId, apiKey]);

      useEffect(() => {

        let intervalId;
        if (threadVisible && selectedThread) {
            console.log(selectedThread.channelId, selectedThread.messageId);
            const fetchReplies = async () => {        
                try {
                    const response = await fetch(`http://127.0.0.1:5000/channels/${selectedThread.channelId}/threads/${selectedThread.messageId}`, {
                    method: "GET",
                    headers: {
                    "Content-Type": "application/json",
                    Authorization: apiKey,
                    },
                });
                if (!response.ok) throw new Error("Failed to fetch replies");
        
                const data = await response.json();
                setThreadReplies(data.replies || []);
                } catch (error) {
                setError("Failed to fetch replies :(");
                }
            };
            fetchReplies();
            intervalId = setInterval(fetchReplies, 5000);
            return () => {clearInterval(intervalId)};
        }
      }, [threadVisible, selectedThread]);

      const handleSendMessage = async (e) => {
        e.preventDefault();
        try { 
            const response = await fetch(`http://127.0.0.1:5000/channels/${channelId}`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: apiKey,
                },
                body: JSON.stringify({ content: newMessage }),
            });
            const data = await response.json();
        }
        catch (error) {
            setError("Failed to send message :(");
        }
        finally {
            setNewMessage("");
        }

      };
    

        // Open the thread panel
        const openThread = (message) => {
            setSelectedMessage(message);
            setThreadVisible(true);
            routeToPage(`/channel/${channelId}/threads/${message.id}`);

            // fetchReplies(message.id);
        };

        // Close the thread panel
        const closeThread = () => {
            setThreadVisible(false);
            setSelectedMessage(null);
            setThreadReplies([]);
        };

    const handleSendReply = async (e) => {
        e.preventDefault();
        try {
            console.log(`http://127.0.0.1.5000/channels/${selectedThread.channelId}/threads/${selectedThread.messageId}`);
            const response = await fetch(`http://127.0.0.1:5000/channels/${selectedThread.channelId}/threads/${selectedThread.messageId}`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: apiKey,
                },
                body: JSON.stringify({ content: newMessage }),
            });
            const data = await response.json();
        }
        catch (error) {
            setError("Failed to send reply :(");
        }
        finally {
            setNewMessage("");
        }
    }

    const renderMessageContent = (content) => {
        const imageMatch = content.match(imageRegex);
        if (imageMatch) {
          const imageUrl = imageMatch[0];
          return (
            <>
              <span>{content.replace(imageRegex, "")}</span>
              <img src={imageUrl} alt="Message attachment" style={{ maxWidth: "100%", marginTop: "10px" }} />
            </>
          );
        } else {
          return <span>{content}</span>;
        }
      };


      if (channelId === null) return <p>no channel selected</p>;
      if (loading) return <p>Loading...</p>;
    
      return (
        <div style={{ display: "flex", height: "100vh" }}>
            {isNarrowScreen ? (
            <>
                {!threadVisible && (
                <div style={{ width: "100%", padding: "10px" }}>

                <h1>Channel Messages</h1>
                <button onClick={() => routeToPage("/")}>Back to Channels</button>
                {messages.length === 0 ? (
                    <p>No messages in this channel.</p>
                ) : (
                    <ul>
                    {messages.map((message) => (
                        <li key={message.id}>
                        <strong>{message.username}:</strong> 
                        {/* {message.content} */}
                        {renderMessageContent(message.content)}{" "}
                        <small>{message.timestamp}</small>
                        <br />
                        <small 
                            onClick={() => openThread(message)} 
                            style={{ cursor: 'pointer', transition: 'color 0.3s ease' }}
                            onMouseEnter={(e) => e.target.style.color = '#888'} 
                            onMouseLeave={(e) => e.target.style.color = ''}> 
                            Reply ({message.reply_count} replies)
                        </small>
                            <Reactions
                            channelId={channelId}
                            messageId={message.id}
                            emojis={['👍', '👎', '❤️', '😂', '🔥']} // Emojis you support
                            />
                        </li>
                    ))}
                    </ul>
                )}
                {/* Form to send a new message */}
                <form onSubmit={handleSendMessage}>
                    <textarea
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    placeholder="Type a message..."
                    required
                    />
                    <button type="submit">Send</button>
                </form>
                </div>
                )
            }

            {threadVisible && (
                <div>

                <button onClick={closeThread} style={{ float: "right" }}>Close</button>
                    <h3>Replies to: {selectedMessage.content}</h3>
                    {threadReplies.length === 0 ? (
                        <p>No replies yet.</p>
                    ) : (
                        <ul>
                        {threadReplies.map((reply) => (
                            <li key={reply.id}>
                            <strong>{reply.username}:</strong> 
                            {renderMessageContent(reply.content)}{" "}
                            <small>{reply.timestamp}</small>
                            <Reactions
                            channelId={channelId}
                            messageId={reply.id}
                            emojis={['👍', '👎', '❤️', '😂', '🔥']} // Emojis you support
                            />
                            </li>
                        ))}
                        </ul>
                    )}
                    <form onSubmit={handleSendReply}>
                        <textarea
                        value={newMessage}
                        onChange={(e) => setNewMessage(e.target.value)}
                        placeholder="Type a reply..."
                        required
                        />
                        <button type="submit">Reply</button>
                    </form>
                </div>
            )}
            </>
            ):(
            <>
                <div style={{ width: threadVisible ? "60%" : "100%", padding: "10px" }}>
      <h1>Channel Messages</h1>
          <button onClick={() => routeToPage("/")}>Back to Channels</button>
          {messages.length === 0 ? (
            <p>No messages in this channel.</p>
          ) : (
            <ul>
              {messages.map((message) => (
                <li key={message.id}>
                  <strong>{message.username}:</strong> 
                  {/* {message.content} */}
                  {renderMessageContent(message.content)}{" "}
                   <small>{message.timestamp}</small>
                  <br />
                  <small 
                    onClick={() => openThread(message)} 
                    style={{ cursor: 'pointer', transition: 'color 0.3s ease' }}
                    onMouseEnter={(e) => e.target.style.color = '#888'} 
                    onMouseLeave={(e) => e.target.style.color = ''}> 
                       Reply ({message.reply_count} replies)
                   </small>
                    <Reactions
                    channelId={channelId}
                    messageId={message.id}
                    emojis={['👍', '👎', '❤️', '😂', '🔥']} // Emojis you support
                    />
                </li>
              ))}
            </ul>
          )}
          {/* Form to send a new message */}
          <form onSubmit={handleSendMessage}>
            <textarea
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              placeholder="Type a message..."
              required
            />
            <button type="submit">Send</button>
          </form>
        </div>

       { /* Thread Panel */}
        {threadVisible && (
            <div style={{ width: "40%", borderLeft: "1px solid #ccc", padding: "10px" }}>
            <button onClick={closeThread} style={{ float: "right" }}>Close</button>
            <h3>Replies to: {selectedMessage.content}</h3>
            {threadReplies.length === 0 ? (
                <p>No replies yet.</p>
            ) : (
                <ul>
                {threadReplies.map((reply) => (
                    <li key={reply.id}>
                    <strong>{reply.username}:</strong> 
                    {renderMessageContent(reply.content)}{" "}
                    <small>{reply.timestamp}</small>
                    <Reactions
                    channelId={channelId}
                    messageId={reply.id}
                    emojis={['👍', '👎', '❤️', '😂', '🔥']} // Emojis you support
                    />
                    </li>
                ))}
                </ul>
            )}
            <form onSubmit={handleSendReply}>
                <textarea
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                placeholder="Type a reply..."
                required
                />
                <button type="submit">Reply</button>
            </form>
            </div>
         )}
            </>
            )}
        </div>
        
    );

};


export default ChannelPage;