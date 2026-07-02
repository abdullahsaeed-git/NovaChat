import React, { createContext, useContext, useState, useEffect } from "react";
import type { ReactNode } from "react";
import { supabase } from "../lib/supabase";

import { signIn, signUp, signOut } from "./auth";
import type { User, Chat, Connection, BlockEntry } from "../types";
import { MessageStatus, MessageType } from "../types";

interface StoreContextType {
  currentUser: User | null;
  users: User[];
  chats: Chat[];
  connections: Connection[];
  blocks: BlockEntry[];
  aliases: Record<string, Record<string, string>>;
  theme: "light" | "dark";

  loginWithPassword: (email: string, password: string) => Promise<void>;

  signupWithPassword: (
    email: string,
    username: string,
    displayName: string,
    password: string,
  ) => Promise<void>;

//   loginAsDummy: (
//     username: string,
//     displayName: string,
//     color: string,
//     avatar: string,
//   ) => Promise<void>;
  logout: () => Promise<void>;
  toggleTheme: () => void;

  sendMessage: (
    chatId: string,
    content: string,
    type?: MessageType,
    replyToId?: string,
  ) => Promise<void>;
  createChat: (targetUsername: string) => Promise<string>;

  handleRequest: (
    targetUserId: string,
    action: "accept" | "reject",
  ) => Promise<void>;
  getConnection: (otherUserId: string) => Connection | undefined;

  blockUser: (userId: string, showOtherSide: boolean) => Promise<void>;
  unblockUser: (userId: string) => Promise<void>;
  handleCatchUp: (userId: string, entertain: boolean) => Promise<void>;
  getBlockStatus: (otherUserId: string) => {
    amIBlocker: boolean;
    isMeBlocked: boolean;
    showOtherSide: boolean;
    blockTimestamp: number;
  };

  updateProfile: (data: Partial<User>) => Promise<void>;
  setAlias: (userId: string, alias: string | undefined) => Promise<void>;
  pinChat: (chatId: string) => Promise<void>;
  hideChat: (chatId: string) => Promise<void>;
  deleteChat: (
    chatId: string,
    mode: "hide" | "clear" | "delete",
  ) => Promise<void>;
  deleteMessage: (
    chatId: string,
    messageId: string,
    forEveryone: boolean,
  ) => Promise<void>;
  forwardMessages: (
    messageIds: string[],
    targetUserId: string,
  ) => Promise<void>;
  markChatAsRead: (chatId: string) => Promise<void>;
  getUnreadCount: (chat: Chat) => number;

  getDisplayName: (userId: string) => string;
  getChatAvatar: (userId: string) => string;
}

const StoreContext = createContext<StoreContextType | undefined>(undefined);

// const loadData = (key: string, defaultVal: any) => {
//   const saved = localStorage.getItem(key);
//   return saved ? JSON.parse(saved) : defaultVal;
// };

// const saveData = (key: string, val: any) => {
//   localStorage.setItem(key, JSON.stringify(val));
// };
// Replace your current state block with this clean version:


export const StoreProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [chats, setChats] = useState<Chat[]>([]);
  const [connections, setConnections] = useState<Connection[]>([]);
  const [blocks, setBlocks] = useState<BlockEntry[]>([]);
  const [aliases, setAliases] = useState<Record<string, Record<string, string>>>({});
  const [theme, setTheme] = useState<"light" | "dark">("light");
//   useEffect(() => {
//     saveData("currentUser", currentUser);
//   }, [currentUser]);
//   useEffect(() => {
//     saveData("users", users);
//   }, [users]);
//   useEffect(() => {
//     saveData("chats", chats);
//   }, [chats]);
//   useEffect(() => {
//     saveData("connections", connections);
//   }, [connections]);
//   useEffect(() => {
//     saveData("blocks", blocks);
//   }, [blocks]);
  // useEffect(() => { saveData('aliases', aliases); }, [aliases]);

  useEffect(() => {
    const savedTheme = localStorage.getItem("theme") as "light" | "dark";
    if (savedTheme) {
      setTheme(savedTheme);
      document.documentElement.classList.toggle("dark", savedTheme === "dark");
    } else if (window.matchMedia("(prefers-color-scheme: dark)").matches) {
      setTheme("dark");
      document.documentElement.classList.add("dark");
    }
  }, []);

  useEffect(() => {
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (_, session) => {
      if (!session) {
        setCurrentUser(null);
        return;
      }

      await loadCurrentUser(session.user.id);
    });

    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    const initializeAuth = async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (session) {
        await loadCurrentUser(session.user.id);
      }
    };

    initializeAuth();
  }, []);

  // Add this inside StoreProvider in store.tsx, right below your other useEffects
  useEffect(() => {
    if (!currentUser) return;

    // Subscribe to incoming messages
    const messageSubscription = supabase
      .channel("public:messages")
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "messages",
        },
        (payload) => {
          const newMessage = payload.new;
          // If we aren't the sender, reload chats to fetch the new message
          if (newMessage.sender_id !== currentUser.id) {
            loadChats(currentUser.id);
          }
        },
      )
      .subscribe();

    // Subscribe to connection requests (optional but recommended)
    const connectionSubscription = supabase
      .channel("public:connections")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "connections" },
        () => loadConnections(),
      )
      .subscribe();

    return () => {
      supabase.removeChannel(messageSubscription);
      supabase.removeChannel(connectionSubscription);
    };
  }, [currentUser]);

  // Replace your empty/basic useEffects with this comprehensive listener
  useEffect(() => {
    if (!currentUser) return;

    // Listen to ALL relevant tables for real-time updates
    const channel = supabase
      .channel("schema-db-changes")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "messages" },
        () => {
          loadChats(currentUser.id);
        },
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "connections" },
        () => {
          loadConnections();
        },
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "blocks" },
        () => {
          loadBlocks();
        },
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [currentUser]);

  const toggleTheme = () => {
    const newTheme = theme === "light" ? "dark" : "light";
    setTheme(newTheme);
    localStorage.setItem("theme", newTheme);
    document.documentElement.classList.toggle("dark");
  };

//   const generateId = () => Math.random().toString(36).substr(2, 9);
const loadCurrentUser = async (userId: string) => {
    const { data: profile, error } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", userId)
      .maybeSingle();

    if (error) {
      throw error;
    }

   // --- ADD THIS SAFETY CHECK ---
    if (!profile) {
      console.warn("Auth session exists, but profile is missing. Forcing logout to clear invalid state.");
      
      // Attempt official logout, but catch the 403 error silently if the user is already dead on the server
      await supabase.auth.signOut().catch(() => console.log("Server rejected logout, proceeding with local wipe."));
      
      // Forcefully wipe the local storage to break any infinite loops
      localStorage.clear();
      setCurrentUser(null);
      window.location.reload(); // Hard reset the application state
      return; 
    }
    // -----------------------------
    // -----------------------------

    const user: User = {
      id: profile.id,
      username: profile.username,
      displayName: profile.display_name,
      avatarUrl: profile.avatar_url,
      bio: profile.bio,
      privacy: profile.privacy,
      preventForwardCopy: profile.prevent_forward_copy,
      color: profile.color,
      avatar: profile.avatar,
      status: profile.status,
    };

    setCurrentUser(user);

    await Promise.all([
      loadUsers(),
      loadConnections(),
      loadBlocks(),
      loadAliases(),
      loadChats(user.id),
    ]);
  };

  const loadUsers = async () => {
    const { data, error } = await supabase.from("profiles").select("*");

    if (error) {
      throw error;
    }

    const loadedUsers: User[] = data.map((profile) => ({
      id: profile.id,
      username: profile.username,
      displayName: profile.display_name,
      avatarUrl: profile.avatar_url,
      bio: profile.bio,
      privacy: profile.privacy,
      preventForwardCopy: profile.prevent_forward_copy,
      color: profile.color,
      avatar: profile.avatar,
      status: profile.status,
    }));

    setUsers(loadedUsers);
    console.log("Loaded Users:", loadedUsers);
  };

  const loadConnections = async () => {
    const { data, error } = await supabase.from("connections").select("*");
    if (error) throw error;

    const loadedConnections: Connection[] = data.map((connection) => ({
      id: `${connection.requester_id}-${connection.receiver_id}`, // Generate required ID
      requesterId: connection.requester_id,
      receiverId: connection.receiver_id, // Fixed: Used to be recipientId
      status: connection.status,
    }));
    setConnections(loadedConnections);
  };

  const loadChats = async (userId: string) => {
    // 1. Load memberships
    const { data: memberships, error: memberError } = await supabase
      .from("chat_members")
      .select("chat_id")
      .eq("user_id", userId);

    if (memberError) throw memberError;

    if (!memberships || memberships.length === 0) {
      setChats([]);
      return;
    }

    // 2. Chats deleted by current user
    const { data: deletedChats, error: deletedError } = await supabase
      .from("deleted_chats")
      .select("chat_id")
      .eq("user_id", userId);

    if (deletedError) throw deletedError;

    const hiddenIds = deletedChats?.map((c) => c.chat_id) ?? [];

    // 3. Visible chat ids
    const chatIds = memberships
      .map((m) => m.chat_id)
      .filter((id) => !hiddenIds.includes(id));

    if (chatIds.length === 0) {
      setChats([]);
      return;
    }

    // 4. Load members
    const { data: members, error: membersError } = await supabase
      .from("chat_members")
      .select("*")
      .in("chat_id", chatIds);

    if (membersError) throw membersError;

    // 5. Load messages
    const { data: messages, error: messageError } = await supabase
      .from("messages")
      .select("*")
      .in("chat_id", chatIds)
      .order("created_at", { ascending: true });

    if (messageError) throw messageError;

    // 6. Load read receipts
    const messageIds = (messages ?? []).map((m) => m.id);

    let reads: any[] = [];

    if (messageIds.length > 0) {
      const { data, error } = await supabase
        .from("message_reads")
        .select("*")
        .in("message_id", messageIds);

      if (error) throw error;

      reads = data ?? [];
    }

    // Add this step inside your loadChats function, right before step 7 (Build chats)
    const { data: hiddenData, error: hiddenError } = await supabase
      .from("hidden_messages")
      .select("message_id")
      .eq("user_id", userId);

    if (hiddenError) throw hiddenError;

    const hiddenMessageIds = hiddenData?.map((h) => h.message_id) || [];

    // 7. Build chats
    const loadedChats: Chat[] = chatIds.map((chatId) => ({
      id: chatId,

      participants:
        members?.filter((m) => m.chat_id === chatId).map((m) => m.user_id) ??
        [],

      messages:
        messages
          ?.filter(
            (m) => m.chat_id === chatId && !hiddenMessageIds.includes(m.id),
          ) // Added filter here
          .map((m) => ({
            id: m.id,
            senderId: m.sender_id,
            receiverId: "",
            content: m.content,
            type: m.type,
            timestamp: new Date(m.created_at).getTime(),

            status: reads.some(
              (r) => r.message_id === m.id && r.user_id !== m.sender_id,
            )
              ? MessageStatus.READ
              : MessageStatus.SENT,

            replyToId: m.reply_to ?? "",

            forwarded: false,
            forwardedFromId: "",

            deletedBy: [],

            isDeletedForAll: m.deleted,

            wasDuringBlock: false,
            isEntertained: false,
          })) ?? [],

      pinnedBy: [],
      hiddenBy: [],
    }));

    setChats(loadedChats);

    console.log("Loaded Chats:", loadedChats);
  };

  const loadBlocks = async () => {
    const { data, error } = await supabase.from("blocks").select("*");

    if (error) {
      throw error;
    }

    const loadedBlocks: BlockEntry[] = data.map((block) => ({
      blockerId: block.blocker_id,
      blockedId: block.blocked_id,

      // React uses showOtherSide
      // Database stores silent
      showOtherSide: !block.silent,

      timestamp: new Date(block.created_at).getTime(),
    }));

    console.log("Loaded Blocks:", loadedBlocks);

    setBlocks(loadedBlocks);
  };

  const loadAliases = async () => {
    const { data, error } = await supabase.from("aliases").select("*");

    if (error) {
      throw error;
    }

    const loadedAliases: Record<string, Record<string, string>> = {};

    data.forEach((row) => {
      if (!loadedAliases[row.owner_id]) {
        loadedAliases[row.owner_id] = {};
      }

      loadedAliases[row.owner_id][row.target_user_id] = row.alias;
    });

    console.log("Loaded Aliases:", loadedAliases);

    setAliases(loadedAliases);
  };

  const loginWithPassword = async (email: string, password: string) => {
    const { data, error } = await signIn(email, password);

    if (error) throw error;

    if (!data.user) throw new Error("Login failed.");

    await loadCurrentUser(data.user.id);
  };

 const signupWithPassword = async (
    email: string,
    username: string,
    displayName: string,
    password: string,
  ) => {
    // Pass the extra arguments to your auth function
    const { data, error } = await signUp(email, password, username, displayName);

    if (error) throw error;
    if (!data.user) throw new Error("User was not created.");

    // Guarantee the profile exists immediately to prevent crashes
    const { error: profileError } = await supabase.from('profiles').upsert({
        id: data.user.id,
        username: username.toLowerCase(),
        display_name: displayName,
        avatar: displayName.charAt(0).toUpperCase(),
        color: 'bg-indigo-600',
        status: 'online',
        privacy: 'public',
        prevent_forward_copy: false
    });

    if (profileError) throw profileError;
  };

//   const loginAsDummy = async (
//     username: string,
//     displayName: string,
//     color: string,
//     avatar: string,
//   ) => {
//     let user = users.find((u) => u.username === username.toLowerCase());
//     if (!user) {
//       user = {
//         id: generateId(),
//         username: username.toLowerCase(),
//         displayName,
//         avatarUrl: "",
//         bio: "Dummy account for testing.",
//         privacy: "public",
//         preventForwardCopy: false,
//         color,
//         avatar,
//         status: "online",
//       };
//       setUsers((prev) => [...prev, user!]);
//     }
//     setCurrentUser(user);
//   };
  const logout = async () => {
    const { error } = await signOut();

    if (error) {
      throw error;
    }

    setCurrentUser(null);
  };

  const getBlockStatus = (otherUserId: string) => {
    if (!currentUser)
      return {
        amIBlocker: false,
        isMeBlocked: false,
        showOtherSide: false,
        blockTimestamp: 0,
      };
    const myBlock = blocks.find(
      (b) => b.blockerId === currentUser.id && b.blockedId === otherUserId,
    );
    const theirBlock = blocks.find(
      (b) => b.blockerId === otherUserId && b.blockedId === currentUser.id,
    );
    return {
      amIBlocker: !!myBlock,
      isMeBlocked: !!theirBlock,
      showOtherSide: theirBlock
        ? theirBlock.showOtherSide
        : myBlock
          ? myBlock.showOtherSide
          : false,
      blockTimestamp: myBlock
        ? myBlock.timestamp
        : theirBlock
          ? theirBlock.timestamp
          : 0,
    };
  };

const getConnection = (otherUserId: string) => {
    if (!currentUser) return undefined;
    return connections.find(
      (c) =>
        (c.requesterId === currentUser.id && c.receiverId === otherUserId) || // Fixed
        (c.requesterId === otherUserId && c.receiverId === currentUser.id),   // Fixed
    );
  };

  const getUnreadCount = (chat: Chat) => {
    if (!currentUser) return 0;

    return chat.messages.filter(
      (m) => m.senderId !== currentUser.id && m.status !== MessageStatus.READ,
    ).length;
  };

  const sendMessage = async (
    chatId: string,
    content: string,
    type: MessageType = MessageType.TEXT,
    replyToId?: string,
  ) => {
    if (!currentUser) return;

    console.log("Sending...");

    const chat = chats.find((c) => c.id === chatId);

    if (!chat) throw new Error("Chat not found");

    const otherUserId = chat.participants.find((p) => p !== currentUser.id)!;

    const connection = getConnection(otherUserId);

    if (connection?.status === "pending") return;

    const blockStatus = getBlockStatus(otherUserId);

    if (
      blockStatus.amIBlocker ||
      (blockStatus.isMeBlocked && blockStatus.showOtherSide)
    )
      return;
    console.log({
      chat_id: chatId,
      sender_id: currentUser.id,
      content,
      type,
      reply_to: replyToId || null,
    });

    const { error } = await supabase.from("messages").insert({
      chat_id: chatId,
      sender_id: currentUser.id,
      content,
      type,
      reply_to: replyToId || null,
      edited: false,
      deleted: false,
    });

    await supabase.from("deleted_chats").delete().eq("chat_id", chatId);

    if (error) {
      console.error(error);
      throw error;
    }

    await loadChats(currentUser.id);
  };

  const createChat = async (targetUsername: string): Promise<string> => {
    if (!currentUser) throw new Error("Not logged in");

    const target = users.find(
      (u) => u.username === targetUsername.toLowerCase(),
    );

    if (!target) throw new Error("Username not available.");

    if (target.id === currentUser.id)
      throw new Error("Cannot chat with yourself.");

    // -------------------------
    // Existing connection
    // -------------------------

   let connection = connections.find(
      (c) =>
        (c.requesterId === currentUser.id && c.receiverId === target.id) || // Fixed
        (c.requesterId === target.id && c.receiverId === currentUser.id),   // Fixed
    );

    if (!connection) {
      const { error } = await supabase.from("connections").insert({
        requester_id: currentUser.id,
        receiver_id: target.id,
        status: target.privacy === "private" ? "pending" : "accepted",
      });

      if (error) throw error;

// Old: await loadConnections(currentUser.id);
// New:
await loadConnections();
    }

    // -------------------------
    // Already have chat?
    // -------------------------

    const existingChat = chats.find(
      (c) =>
        c.participants.includes(currentUser.id) &&
        c.participants.includes(target.id),
    );

    if (existingChat) return existingChat.id;

    // -------------------------
    // Create Chat
    // -------------------------

    const { data: chat, error: chatError } = await supabase
      .from("chats")
      .insert({
        is_group: false,
        created_by: currentUser.id,
        name: null,
      })
      .select()
      .single();

    if (chatError) throw chatError;

    // -------------------------
    // Add Members
    // -------------------------

    const { error: memberError } = await supabase.from("chat_members").insert([
      {
        chat_id: chat.id,
        user_id: currentUser.id,
        role: "member",
      },
      {
        chat_id: chat.id,
        user_id: target.id,
        role: "member",
      },
    ]);

    if (memberError) throw memberError;

    await loadChats(currentUser.id);

    return chat.id;
  };

  const handleRequest = async (
    targetUserId: string,
    action: "accept" | "reject",
  ) => {
    if (!currentUser) return;

    const newStatus = action === "accept" ? "accepted" : "rejected";

    const { error } = await supabase
      .from("connections")
      .update({ status: newStatus })
      .match({
        requester_id: targetUserId,
        receiver_id: currentUser.id,
      });

    if (error) throw error;

    // Refresh local state from the source of truth
    await loadConnections();
  };

  const blockUser = async (userId: string, showOtherSide: boolean) => {
    if (!currentUser) return;

    const { error } = await supabase.from("blocks").insert({
      blocker_id: currentUser.id,
      blocked_id: userId,
      silent: !showOtherSide,
    });

    if (error) throw error;
    await loadBlocks();
  };

  const unblockUser = async (userId: string) => {
    if (!currentUser) return;

    const { error } = await supabase.from("blocks").delete().match({
      blocker_id: currentUser.id,
      blocked_id: userId,
    });

    if (error) throw error;
    await loadBlocks();
  };

  const handleCatchUp = async (userId: string, entertain: boolean) => {
    if (!currentUser) return;
    const myBlock = blocks.find(
      (b) => b.blockerId === currentUser.id && b.blockedId === userId,
    );
    const blockTime = myBlock ? myBlock.timestamp : 0;

    setChats((prev) =>
      prev.map((c) => {
        if (
          c.participants.includes(currentUser.id) &&
          c.participants.includes(userId)
        ) {
          return {
            ...c,
            messages: c.messages.map((m) => {
              if (
                m.senderId === userId &&
                m.timestamp > blockTime &&
                m.wasDuringBlock
              ) {
                if (entertain) {
                  return { ...m, isEntertained: true };
                } else {
                  return { ...m, deletedBy: [...m.deletedBy, currentUser.id] };
                }
              }
              return m;
            }),
          };
        }
        return c;
      }),
    );
    await unblockUser(userId);
  };
  const setAlias = async (userId: string, alias: string | undefined) => {
    if (!currentUser) return;

    if (alias && alias.trim() !== "") {
      const { error } = await supabase.from("aliases").upsert(
        {
          owner_id: currentUser.id,
          target_user_id: userId,
          alias: alias.trim(),
        },
        {
          onConflict: "owner_id,target_user_id",
        },
      );

      if (error) {
        console.error(error);
        return;
      }
    } else {
      const { error } = await supabase
        .from("aliases")
        .delete()
        .eq("owner_id", currentUser.id)
        .eq("target_user_id", userId);

      if (error) {
        console.error(error);
        return;
      }
    }

    await loadAliases();
  };

  const updateProfile = async (data: Partial<User>) => {
    if (!currentUser) return;

    const { error } = await supabase
      .from("profiles")
      .update({
        display_name: data.displayName,
        username: data.username,
        bio: data.bio,
        privacy: data.privacy,
        prevent_forward_copy: data.preventForwardCopy,
      })
      .eq("id", currentUser.id);

    if (error) throw error;

    // Refresh the user state from the database
    await loadCurrentUser(currentUser.id);
  };

  const pinChat = async (chatId: string) => {
    if (!currentUser) return;

    // Check if it's already pinned
    const isPinned = chats
      .find((c) => c.id === chatId)
      ?.pinnedBy.includes(currentUser.id);

    if (isPinned) {
      const { error } = await supabase
        .from("pinned_chats")
        .delete()
        .match({ user_id: currentUser.id, chat_id: chatId });
      if (error) throw error;
    } else {
      const { error } = await supabase
        .from("pinned_chats")
        .insert({ user_id: currentUser.id, chat_id: chatId });
      if (error) throw error;
    }

    await loadChats(currentUser.id);
  };

  const hideChat = async (chatId: string) => {
    if (!currentUser) return;

    const { error } = await supabase
      .from("deleted_chats") // You already have this table!
      .upsert({ user_id: currentUser.id, chat_id: chatId });

    if (error) throw error;
    await loadChats(currentUser.id);
  };

 // Added the 'mode' argument to satisfy the Interface, even if we handle them the same way in the DB for now
  const deleteChat = async (chatId: string, _mode: "hide" | "clear" | "delete") => {
    if (!currentUser) return;

    const { error } = await supabase.from("deleted_chats").upsert({
      user_id: currentUser.id,
      chat_id: chatId,
    });

    if (error) throw error;
    await loadChats(currentUser.id);
  };

  const deleteMessage = async (
    _chatId: string,
    messageId: string,
    forEveryone: boolean,
  ) => {
    if (!currentUser) return;

    if (forEveryone) {
      // Scrub the content globally
      const { error } = await supabase
        .from("messages")
        .update({
          deleted: true,
          content: "This message was deleted",
        })
        .match({ id: messageId, sender_id: currentUser.id });

      if (error) throw error;
    } else {
      // Hide only for the current user
      const { error } = await supabase
        .from("hidden_messages")
        .insert({ user_id: currentUser.id, message_id: messageId });

      if (error) throw error;
    }

    await loadChats(currentUser.id);
  };
  const forwardMessages = async (
    messageIds: string[],
    targetUserId: string,
  ) => {
    if (!currentUser) return;

    // 1. Get the target user's username to ensure a chat exists
    const targetUser = users.find((u) => u.id === targetUserId);
    if (!targetUser) return;

    // 2. Guarantee the chat exists
    const chatId = await createChat(targetUser.username);

    // 3. Gather the messages being forwarded
    const msgsToForward = chats
      .flatMap((c) => c.messages)
      .filter((m) => messageIds.includes(m.id));

    if (msgsToForward.length === 0) return;

    // 4. Prepare the batch insert payload
    const inserts = msgsToForward.map((m) => ({
      chat_id: chatId,
      sender_id: currentUser.id, // You are the new sender
      content: m.content,
      type: m.type,
      forwarded: true,
      forwarded_from_id: m.senderId, // Track original author
      edited: false,
      deleted: false,
    }));

    const { error } = await supabase.from("messages").insert(inserts);

    if (error) throw error;
    await loadChats(currentUser.id);
  };
  const markChatAsRead = async (chatId: string) => {
    if (!currentUser) return;

    const chat = chats.find((c) => c.id === chatId);

    if (!chat) return;

    const unread = chat.messages.filter(
      (m) => m.senderId !== currentUser.id && m.status !== MessageStatus.READ,
    );

    if (unread.length === 0) return;

    const rows = unread.map((m) => ({
      message_id: m.id,
      user_id: currentUser.id,
    }));

    const { error } = await supabase.from("message_reads").upsert(rows, {
      onConflict: "message_id,user_id",
    });

    if (error) throw error;

    await loadChats(currentUser.id);
  };
  const getDisplayName = (userId: string) => {
    if (currentUser && aliases[currentUser.id]?.[userId]) {
      return aliases[currentUser.id][userId];
    }
    const user = users.find((u) => u.id === userId);
    return user ? user.displayName : "Unknown";
  };

  const getChatAvatar = (userId: string) => {
    const user = users.find((u) => u.id === userId);
    if (!user) return "";
    if (user.avatarUrl) return user.avatarUrl;
    return "";
  };

  return (
    <StoreContext.Provider
      value={{
        currentUser,
        users,
        chats,
        connections,
        blocks,
        aliases,
        theme,
        loginWithPassword,
        signupWithPassword,
        // loginAsDummy,
        logout,
        toggleTheme,
        sendMessage,
        createChat,
        handleRequest,
        getConnection,
        blockUser,
        unblockUser,
        handleCatchUp,
        getBlockStatus,
        updateProfile,
        setAlias,
        pinChat,
        hideChat,
        deleteChat,
        deleteMessage,
        forwardMessages,
        markChatAsRead,
        getUnreadCount,
        getDisplayName,
        getChatAvatar,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
};

export const useStore = () => {
  const context = useContext(StoreContext);
  if (!context) throw new Error("useStore must be used within StoreProvider");
  return context;
};
