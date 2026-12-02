
/* =========================================================
   NOVA MEMORY SYSTEM
   Topic-based chat history + long-term memory
   ========================================================= */

const NOVA_MEMORY = (() => {
  "use strict";

  // Storage keys
  const STORAGE_TOPICS = "nova_topics_v1";
  const STORAGE_ACTIVE_TOPIC = "nova_active_topic_v1";
  const STORAGE_FACTS = "nova_long_term_facts_v1";

  // Limits
  const MAX_MESSAGES_PER_TOPIC = 60;
  const MAX_FACTS = 30;

  // Default topics
  const DEFAULT_TOPICS = [
    { id: "general", label: "General" },
    { id: "nova", label: "NOVA Project" },
    { id: "tasks", label: "Tasks" },
    { id: "content", label: "Content Creation" }
  ];

  // Safely read JSON from localStorage
  function readStorage(key, fallback) {
    try {
      const value = localStorage.getItem(key);

      if (!value) return fallback;

      return JSON.parse(value);
    } catch (error) {
      console.error("NOVA Memory: Failed to read", key, error);
      return fallback;
    }
  }

  // Safely save JSON to localStorage
  function writeStorage(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (error) {
      console.error("NOVA Memory: Failed to save", key, error);
      return false;
    }
  }

  // Create default topic storage
  function createDefaultTopics() {
    const topics = {};

    DEFAULT_TOPICS.forEach(topic => {
      topics[topic.id] = {
        id: topic.id,
        label: topic.label,
        messages: [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
    });

    return topics;
  }

  // Load topics
  let topics = readStorage(
    STORAGE_TOPICS,
    createDefaultTopics()
  );

  // Ensure default topics exist
  DEFAULT_TOPICS.forEach(topic => {
    if (!topics[topic.id]) {
      topics[topic.id] = {
        id: topic.id,
        label: topic.label,
        messages: [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
    }
  });

  // Load active topic
  let activeTopicId = readStorage(
    STORAGE_ACTIVE_TOPIC,
    "general"
  );

  if (!topics[activeTopicId]) {
    activeTopicId = "general";
  }

  // Load long-term facts
  let facts = readStorage(STORAGE_FACTS, []);

  if (!Array.isArray(facts)) {
    facts = [];
  }

  // Save all topics
  function saveTopics() {
    return writeStorage(STORAGE_TOPICS, topics);
  }

  // Save facts
  function saveFacts() {
    return writeStorage(STORAGE_FACTS, facts);
  }

  // Get topic safely
  function getTopic(topicId = activeTopicId) {
    if (!topics[topicId]) {
      topics[topicId] = {
        id: topicId,
        label: topicId,
        messages: [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      saveTopics();
    }

    return topics[topicId];
  }

  // Get topic list
  function getTopicsList() {
    return Object.values(topics)
      .map(topic => ({
        id: topic.id,
        label: topic.label,
        messageCount: topic.messages.length,
        updatedAt: topic.updatedAt
      }))
      .sort((a, b) =>
        new Date(b.updatedAt) - new Date(a.updatedAt)
      );
  }

  // Get active topic ID
  function getActiveTopicId() {
    return activeTopicId;
  }

  // Change active topic
  function setActiveTopic(topicId) {
    if (!topicId || !topics[topicId]) {
      return false;
    }

    activeTopicId = topicId;

    writeStorage(
      STORAGE_ACTIVE_TOPIC,
      activeTopicId
    );

    return true;
  }

  // Get messages from a topic
  function getMessages(topicId = activeTopicId) {
    const topic = getTopic(topicId);

    return [...topic.messages];
  }

  // Add a message
  function addMessage(role, content, topicId = activeTopicId) {
    const topic = getTopic(topicId);

    let message;

    // Supports either:
    // addMessage("user", "Hello")
    // or addMessage({ role: "user", content: "Hello" })
    if (typeof role === "object" && role !== null) {
      message = {
        ...role,
        timestamp: role.timestamp || new Date().toISOString()
      };
    } else {
      message = {
        role: role,
        content: String(content ?? ""),
        timestamp: new Date().toISOString()
      };
    }

    topic.messages.push(message);

    // Keep only the latest messages
    if (topic.messages.length > MAX_MESSAGES_PER_TOPIC) {
      topic.messages = topic.messages.slice(
        -MAX_MESSAGES_PER_TOPIC
      );
    }

    topic.updatedAt = new Date().toISOString();

    saveTopics();

    return message;
  }

  // Clear a topic's messages
  function clearTopic(topicId = activeTopicId) {
    const topic = getTopic(topicId);

    topic.messages = [];
    topic.updatedAt = new Date().toISOString();

    saveTopics();

    return true;
  }

  // Get long-term facts
  function getFacts() {
    return [...facts];
  }

  // Add a long-term fact
  function addFact(content, category = "general") {
    if (!content || typeof content !== "string") {
      return false;
    }

    const normalizedContent = content.trim();

    if (!normalizedContent) {
      return false;
    }

    // Avoid duplicate facts
    const existing = facts.find(fact =>
      fact.content.toLowerCase() ===
      normalizedContent.toLowerCase()
    );

    if (existing) {
      existing.updatedAt = new Date().toISOString();
      saveFacts();
      return existing;
    }

    const fact = {
      id: "fact_" + Date.now(),
      content: normalizedContent,
      category: category,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    facts.push(fact);

    // Keep only the latest facts
    if (facts.length > MAX_FACTS) {
      facts = facts.slice(-MAX_FACTS);
    }

    saveFacts();

    return fact;
  }

  // Search messages and facts
  function search(query) {
    if (!query || typeof query !== "string") {
      return [];
    }

    const term = query.toLowerCase().trim();

    if (!term) return [];

    const results = [];

    Object.values(topics).forEach(topic => {
      topic.messages.forEach(message => {
        const text = String(message.content || "");

        if (text.toLowerCase().includes(term)) {
          results.push({
            type: "message",
            topicId: topic.id,
            topicLabel: topic.label,
            role: message.role,
            content: text,
            timestamp: message.timestamp
          });
        }
      });
    });

    facts.forEach(fact => {
      if (fact.content.toLowerCase().includes(term)) {
        results.push({
          type: "fact",
          content: fact.content,
          category: fact.category,
          timestamp: fact.updatedAt
        });
      }
    });

    return results;
  }

  // Build memory context for the AI
  function buildPromptContext(topicId = activeTopicId) {
    const topic = getTopic(topicId);

    const recentMessages = topic.messages.slice(-12);

    const savedFacts = facts
      .slice(-MAX_FACTS)
      .map(fact => fact.content);

    let context = "";

    if (savedFacts.length > 0) {
      context += "IMPORTANT LONG-TERM MEMORY:\n";
      context += savedFacts.join("\n");
      context += "\n\n";
    }

    if (recentMessages.length > 0) {
      context += "RECENT CONVERSATION:\n";

      recentMessages.forEach(message => {
        context +=
          `${message.role}: ${message.content}\n`;
      });
    }

    return context.trim();
  }

  // Create a new topic
  function createTopic(label = "New Conversation") {
    const id =
      "topic_" +
      Date.now() +
      "_" +
      Math.random().toString(36).slice(2, 7);

    topics[id] = {
      id: id,
      label: label,
      messages: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    saveTopics();

    setActiveTopic(id);

    return id;
  }

  // Rename a topic
  function renameTopic(topicId, newLabel) {
    if (!topics[topicId] || !newLabel) {
      return false;
    }

    topics[topicId].label = newLabel.trim();
    topics[topicId].updatedAt = new Date().toISOString();

    saveTopics();

    return true;
  }

  // Delete a topic
  function deleteTopic(topicId) {
    if (!topics[topicId]) {
      return false;
    }

    // Preserve default topics
    const isDefault = DEFAULT_TOPICS.some(
      topic => topic.id === topicId
    );

    if (isDefault) {
      clearTopic(topicId);
      return true;
    }

    delete topics[topicId];

    if (activeTopicId === topicId) {
      activeTopicId = "general";

      writeStorage(
        STORAGE_ACTIVE_TOPIC,
        activeTopicId
      );
    }

    saveTopics();

    return true;
  }

  // Export memory backup
  function exportMemory() {
    return JSON.stringify({
      version: 1,
      exportedAt: new Date().toISOString(),
      topics: topics,
      activeTopicId: activeTopicId,
      facts: facts
    }, null, 2);
  }

  // Import memory backup
  function importMemory(data) {
    try {
      const backup =
        typeof data === "string"
          ? JSON.parse(data)
          : data;

      if (!backup || typeof backup !== "object") {
        return false;
      }

      if (backup.topics && typeof backup.topics === "object") {
        topics = backup.topics;
      }

      if (Array.isArray(backup.facts)) {
        facts = backup.facts;
      }

      if (backup.activeTopicId && topics[backup.activeTopicId]) {
        activeTopicId = backup.activeTopicId;
      } else {
        activeTopicId = "general";
      }

      saveTopics();
      saveFacts();

      writeStorage(
        STORAGE_ACTIVE_TOPIC,
        activeTopicId
      );

      return true;
    } catch (error) {
      console.error("NOVA Memory: Import failed", error);
      return false;
    }
  }

  // Public API
  return {
    getTopicsList,
    getActiveTopicId,
    setActiveTopic,
    getMessages,
    addMessage,
    clearTopic,
    getFacts,
    addFact,
    search,
    buildPromptContext,

    createTopic,
    renameTopic,
    deleteTopic,
    exportMemory,
    importMemory
  };
})();
