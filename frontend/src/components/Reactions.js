import React, { useEffect, useState } from 'react';

const Reactions = ({ channelId, messageId, emojis }) => {
  const [hoveredEmoji, setHoveredEmoji] = useState(null); // Track hovered emoji
  const [hoveredUsers, setHoveredUsers] = useState([]); // Track users for the hovered emoji
   const [reactions, setReactions] = useState({});
  const apiKey = localStorage.getItem('mnjoo_api_key');
  const [error, setError] = useState(null);

    // console.log("Reactions.js: messageId:", messageId, "reactions:", reactions, "emojis:", emojis, "handleReaction:", handleReaction);
  // Handle hover events for each emoji

  const handleReaction = async (channelId, messageId, emoji) => {
    console.log("handleReaction", messageId, emoji);
    try {
    const response = await fetch(`http://127.0.0.1:5000/channels/${channelId}/messages/${messageId}/reactions`, {
        method: "POST",
        headers: {
        "Content-Type": "application/json",
        Authorization: apiKey,
        },
        body: JSON.stringify({ emoji: emoji }),
    });

    if (!response.ok) throw new Error("Failed to add reaction");

    const updatedReactions = await response.json();
    console.log("updatedReactions:", updatedReactions);

    setReactions((prevReactions) => ({
        ...prevReactions,
        [messageId]: updatedReactions.reactions, // Update the reactions for this message
    }));
    } catch (error) {
    setError("Failed to add reaction :(");
    }
};

     // Fetch reactions on mount or when the messageId changes
  useEffect(() => {
    // if (hoveredEmoji) {
    const fetchReactions = async () => {
      try {
        const response = await fetch(
          `http://127.0.0.1:5000/channels/${channelId}/messages/${messageId}/reactions`,
          {
            method: 'GET',
            headers: {
              'Content-Type': 'application/json',
              Authorization: apiKey,
            },
          }
        );

        if (!response.ok) throw new Error('Failed to fetch reactions');

        const data = await response.json();
        console.log('Fetched reactions:', data);
        setReactions((prevReactions) => ({
          ...prevReactions,
          [messageId]: data.reactions || {}, // Ensure we default to an empty object if no reactions
        }));
      } catch (err) {
        console.error('Failed to fetch reactions:', err);
        setError('Failed to fetch reactions');
      }
    };

    fetchReactions();
// }
  }, [channelId, messageId, apiKey]);


 const handleMouseEnter = (emoji, messageId) => {
    console.log("handleMouseEnter: emoji:", emoji, "messageId:", messageId);
    const messageReactions = reactions[messageId] || {};
    const reactors = messageReactions ? messageReactions[emoji] : [];
    setHoveredEmoji(emoji);
    setHoveredUsers(reactors);
  };

  // Handle mouse leave
  const handleMouseLeave = () => {
    setHoveredEmoji(null);
    setHoveredUsers([]);
  };

  // Render Reactions for a specific message
  const renderReactions = (messageId) => {
    console.log(messageId);
    console.log(reactions);
    const messageReactions = reactions[messageId] || {};
    // console.log(messageReactions)
    // for each reaction in each message, where each reaction is an emoji and has a list of users

    return (
      <div style={{ display: 'flex', alignItems: 'center' }}>
        <p style={{ margin: '0 5px' }}>Reactions:</p>
        {emojis.map((emoji) => {
            // console.log(messageReactions);
        const users = !messageReactions[emoji] ? [] : messageReactions[emoji];

        console.log("users:", users);
          return (
            <div key={emoji} style={{ margin: '0 5px', position: 'relative' }}>
              <span
                style={{ cursor: 'pointer', fontSize: '20px' }}
                onClick={() => handleReaction(channelId, messageId, emoji)}
                onMouseEnter={() => handleMouseEnter(emoji, messageId)}
                onMouseLeave={handleMouseLeave}
              >
                {emoji}
              </span>

              {/* Show the users when hovering over an emoji */}
              {hoveredEmoji === emoji && (
                <div>
                  {users.length > 0 ? (
                    <ul>
                      {users.map((user) => (
                        <li>{user}</li>
                      ))}
                    </ul>
                  ) : (
                    <small>No reactions</small>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    );
  };

  return renderReactions(messageId);
};

export default Reactions;
