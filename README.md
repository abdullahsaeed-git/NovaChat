# NovaChat 💬

NovaChat is a modern, feature-rich, real-time chat application built with React, TypeScript, and Supabase. It features instant messaging, secure user authentication, granular privacy controls (like blocking and message protection), and an AI-powered image studio.

## ✨ Features

### 🔐 Authentication & Profiles

* **Secure Auth:** Email and password authentication powered by Supabase.
* **Quick Login (Dev Mode):** One-click auto-fill for testing accounts during development.
* **Custom Profiles:** Users can set display names, usernames, and bios.
* **Privacy Modes:**
  * **Public:** Anyone can message you immediately.
  * **Private:** Users must send a connection request that you accept/reject.
* **Content Protection:** Toggleable setting to prevent other users from forwarding or copying your messages.

### 💬 Real-Time Chat & Messaging

* **Live Sync:** Real-time message delivery and read receipts via Supabase Realtime subscriptions.
* **Message Status:** Sent and Read indicators.
* **Rich Media:** Send text or image messages.
* **Advanced Message Management:**
  * **Forwarding:** Forward messages to other connections.
  * **Delete for Me:** Hides the message only from your view.
  * **Delete for Everyone:** Scrubs the message content globally.
  * **Copy Options:** Copy raw text, include sender names, or include timestamps.

### 🛡️ Privacy & Moderation

* **Strategic Blocking:**
  * **Overt Block:** The blocked user can see they are blocked.
  * **Silent Block (Ghost Mode):** The blocked user doesn't know; their messages just appear unread.
* **Catch-Up Mode:** When unblocking a user, choose to either read or permanently delete the messages they sent while they were blocked.
* **Aliases/Nicknames:** Set personal, private nicknames for your contacts that only you can see.

### 🤖 AI Studio Integration

* **Image Analysis:** Uses AI (Gemini) to identify and analyze image contents.
* **Magic Editor:** Edit and transform images using AI text prompts before sending them in chat.

### 🎨 UI/UX

* **Responsive Design:** Fully responsive layout built with Tailwind CSS.
* **Dark/Light Mode:** System-aware theme toggling.
* **Chat Organization:** Pin favorite chats to the top or hide/clear entire conversations.

---

## 🛠️ Tech Stack

* **Frontend:** React 18, TypeScript, Vite
* **Styling:** Tailwind CSS
* **Icons:** Lucide React
* **Backend & Database:** Supabase (PostgreSQL, Auth, Realtime)
* **AI Integration:** Google Gemini API

---

## 🚀 Getting Started

### Prerequisites

* Node.js (v18+ recommended)
* A [Supabase](https://supabase.com/) account and project.

### 1. Clone the repository

```bash
git clone https://github.com/yourusername/novachat.git
cd novachat
```

### 2. Install dependencies

```bash
npm install
```

### 3. Environment Variables

Create a `.env.local` file in the root of your project and add your API keys:

```env
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
VITE_GEMINI_API_KEY=your_gemini_api_key  # Required for AI Studio features
```

### 4. Supabase Database Setup

You must configure your Supabase database schema for the application to work. Run the following SQL in your Supabase SQL Editor to generate the required tables:

```sql
-- Profiles Table
CREATE TABLE public.profiles (
  id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  username TEXT UNIQUE NOT NULL,
  display_name TEXT NOT NULL,
  avatar_url TEXT,
  bio TEXT,
  privacy TEXT DEFAULT 'public',
  prevent_forward_copy BOOLEAN DEFAULT false,
  color TEXT,
  avatar TEXT,
  status TEXT DEFAULT 'offline'
);

-- Connections (Friend Requests)
CREATE TABLE public.connections (
  id TEXT PRIMARY KEY,
  requester_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  receiver_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  status TEXT NOT NULL,
  UNIQUE(requester_id, receiver_id)
);

-- Chats
CREATE TABLE public.chats (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  is_group BOOLEAN DEFAULT false,
  created_by UUID REFERENCES public.profiles(id),
  name TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Chat Members
CREATE TABLE public.chat_members (
  chat_id UUID REFERENCES public.chats(id) ON DELETE CASCADE,
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  role TEXT,
  PRIMARY KEY (chat_id, user_id)
);

-- Messages
CREATE TABLE public.messages (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  chat_id UUID REFERENCES public.chats(id) ON DELETE CASCADE,
  sender_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  type TEXT DEFAULT 'text',
  reply_to UUID,
  forwarded BOOLEAN DEFAULT false,
  forwarded_from_id UUID,
  edited BOOLEAN DEFAULT false,
  deleted BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Message Reads (Read Receipts)
CREATE TABLE public.message_reads (
  message_id UUID REFERENCES public.messages(id) ON DELETE CASCADE,
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  PRIMARY KEY (message_id, user_id)
);

-- Blocks
CREATE TABLE public.blocks (
  blocker_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  blocked_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  silent BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  PRIMARY KEY (blocker_id, blocked_id)
);

-- Aliases (Nicknames)
CREATE TABLE public.aliases (
  owner_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  target_user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  alias TEXT NOT NULL,
  PRIMARY KEY (owner_id, target_user_id)
);

-- Hidden Messages (Delete for Me)
CREATE TABLE public.hidden_messages (
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  message_id UUID REFERENCES public.messages(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  PRIMARY KEY (user_id, message_id)
);

-- Pinned Chats
CREATE TABLE public.pinned_chats (
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  chat_id UUID REFERENCES public.chats(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  PRIMARY KEY (user_id, chat_id)
);

-- Deleted/Hidden Chats
CREATE TABLE public.deleted_chats (
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  chat_id UUID REFERENCES public.chats(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  PRIMARY KEY (user_id, chat_id)
);
```

**Crucial Step:** Go to your Supabase Dashboard → **Database** → **Replication** and enable Realtime for the `messages`, `connections`, and `blocks` tables.

### 5. Start the Development Server

```bash
npm run dev
```

Navigate to `http://localhost:5173` in your browser.

---

## 📁 Folder Structure

```text
src/
├── assets/            # Static assets (images, SVGs)
├── components/        # React components (Auth, ChatList, ChatWindow, AITools)
├── lib/               # Utility libraries (supabase client initialization)
├── services/          # Business logic, state management (store.tsx), API calls
├── App.tsx            # Main layout and routing wrapper
├── main.tsx           # React DOM entry point
├── index.css          # Global Tailwind styles
└── types.ts           # TypeScript interfaces and Enums
```