import React, { useState, useEffect } from 'react';
import ChannelPage from './ChannelPage';

const Channels = ({ routeToPage, selectedThread }) => {   
    const [isNarrowScreen, setIsNarrowScreen] = useState(false);

    useEffect(() => {
    const mediaQuery = window.matchMedia("(max-width: 768px)"); // Adjust width as needed
    setIsNarrowScreen(mediaQuery.matches);

    const handleResize = () => setIsNarrowScreen(mediaQuery.matches);
    mediaQuery.addEventListener("change", handleResize);

    return () => mediaQuery.removeEventListener("change", handleResize);
    }, []);


    const [channels, setChannels] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [newChannel, setNewChannel] = useState('');
    const [currentChannel, setCurrentChannel] = useState({ name: '', id: '' });
    const [threadVisible, setThreadVisible] = useState(false);
    const url = window.location.pathname;
    const match = url.match(/\/channel\/(\d+)/); // Matches "/channel/{number}"
    const channelId = match ? match[1] : null;

    const apiKey = localStorage.getItem('mnjoo_api_key');


    const handleCreateChannel = async () => {
        try {
            const response = await fetch('http://127.0.0.1:5000/channels/new', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': apiKey,
                },
                body: JSON.stringify(newChannel),
            });
            const data = await response.json();
            if (response.ok) {
                setChannels([...channels, data]);
            } else {
                setError(data.message);
            }
        }
        catch (error) {
            setError('Failed to create channel. Please try again.');
        }
    }

    const handleChannelClick = (channel) => {  
        setCurrentChannel(channel);
       routeToPage(`/channel/${channel.id}`);
    }

    useEffect(() => {
        const fetchChannels = async () => {
            try {
                const response = await fetch('http://127.0.0.1:5000/channels',
                    {
                        method: 'GET',
                        headers: {
                            'Content-Type': 'application/json',
                            'Authorization': apiKey,
                        },
                    });
                const data = await response.json();
                setChannels(data.channels);
                console.log(data);
                if (!data.channels) {
                    console.log("No channels :(");
                    setChannels([]);
                }
                else {
                    setChannels(data.channels);
                }
                
            } catch (error) {
                setError(error);
            } finally {
                setLoading(false);
            }
        };
        fetchChannels();
        const intervalId = setInterval(fetchChannels, 1000);

        return () => clearInterval(intervalId);
    }, []);

    if (loading) return <p>Loading...</p>;
    if (error) return <p>Error: {error.message}</p>;

    return (
        <div style={{ display: "flex", height: "100vh" }}>
            {isNarrowScreen ? (
            <>
                {!channelId && (
                    <div>
                    <h1>Channels</h1>
                        {channels.length === 0 ? (
                        <p>No Channels</p>  // Display this message if channels is empty
                        ) : (
                        <ul>
                        {channels.map((channel) => (
                            <li
                            key={channel.id}
                            onClick={() => handleChannelClick(channel)}
                            style={{
                                padding: "10px",
                                cursor: "pointer",
                                backgroundColor: currentChannel.id === channel.id ? '#f0f0f0' : 'transparent',
                                borderRadius: "5px",
                                marginBottom: "5px",
                            }}
                            onMouseEnter={(e) => e.target.style.backgroundColor = '#e0e0e0'}
                            onMouseLeave={(e) => e.target.style.backgroundColor = currentChannel.id === channel.id ? '#f0f0f0' : 'transparent'}
                            >
                            <span>{channel.name}</span>
                            <br />
                            <small>  
                                unread: {channel.id === currentChannel.id ? 0 : channel.unread_count}
                            </small>
                            </li> 
                            ))}
                        </ul>
                        )}
                    <input
                        type="text"
                        value={newChannel}
                        onChange={(e) => setNewChannel(e.target.value)}
                    />
                    <button onClick={handleCreateChannel}>Create Channel</button>
                </div>
                )}
                
                {channelId && (
                    <ChannelPage
                    channelId={currentChannel.id}
                    routeToPage={routeToPage}
                    selectedThread={selectedThread}
                    />
                )}
            </>
         ) : (
                <><div style={{ width: "20%", borderRight: "1px solid #ccc", padding: "10px" }}>
                        <h1>Channels</h1>
                        {channels.length === 0 ? (
                            <p>No Channels</p> // Display this message if channels is empty
                        ) : (
                            <ul>
                                {channels.map((channel) => (
                                    <li
                                        key={channel.id}
                                        onClick={() => handleChannelClick(channel)}
                                        style={{
                                            padding: "10px",
                                            cursor: "pointer",
                                            backgroundColor: currentChannel.id === channel.id ? '#f0f0f0' : 'transparent',
                                            borderRadius: "5px",
                                            marginBottom: "5px",
                                        }}
                                        onMouseEnter={(e) => e.target.style.backgroundColor = '#e0e0e0'}
                                        onMouseLeave={(e) => e.target.style.backgroundColor = currentChannel.id === channel.id ? '#f0f0f0' : 'transparent'}
                                    >
                                        <span>{channel.name}</span>
                                        <br />
                                        <small>
                                            unread: {channel.id === currentChannel.id ? 0 : channel.unread_count}
                                        </small>
                                    </li>
                                ))}
                            </ul>
                        )}
                        <input
                            type="text"
                            value={newChannel}
                            onChange={(e) => setNewChannel(e.target.value)} />
                        <button onClick={handleCreateChannel}>Create Channel</button>
                    </div><div style={{ width: "60%", padding: "10px" }}>
                            <h1>{channelId == null ? "Select a channel" : currentChannel.name}</h1>
                            <div>
                                {currentChannel ? (
                                    <ChannelPage
                                        channelId={currentChannel.id}
                                        routeToPage={routeToPage}
                                        selectedThread={selectedThread} />
                                ) : (
                                    <p>Select a channel to view its messages.</p>
                                )}
                            </div>
                        </div></>
              )}
              </div>
        );
    
}
export default Channels;