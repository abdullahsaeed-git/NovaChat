import { supabase } from "../lib/supabase";

export async function signUp(email: string, password: string, username: string, name: string) {
    return await supabase.auth.signUp({
        email,
        password,
        options: {
            data: { username, display_name: name }
        }
    });
}
export async function signIn(
    email: string,
    password: string
) {
    return await supabase.auth.signInWithPassword({
        email,
        password,
    });
}

export async function signOut() {
    return await supabase.auth.signOut();
}

export async function getCurrentSession() {
    return await supabase.auth.getSession();
}