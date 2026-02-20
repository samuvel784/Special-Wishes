import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabaseClient';
import { useNavigate } from 'react-router-dom'

export default function Login() {
  const [user, setUser] = useState(null)
  const [open, setOpen] = useState(false)
  const navigate = useNavigate()

  useEffect(() => {
    // Initial session
    supabase.auth.getUser().then(({ data }) => {
      setUser(data?.user ?? null)
    })

    // Listen to auth changes
    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        setUser(session?.user ?? null)
      }
    )

    return () => listener.subscription.unsubscribe()
  }, [])

  const logout = async () => {
    await supabase.auth.signOut()
    setOpen(false)
  }

  return (
    <div className="fixed top-4 right-4 z-50 relative">
      {!user ? (
        <button
          onClick={() => navigate('/google-auth')}
          className="px-4 py-2 rounded-full bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold shadow-lg"
        >
          Sign up with Google
        </button>
      ) : (
        <>
          <img
            src={user.user_metadata.avatar_url}
            alt="Profile"
            onClick={() => setOpen(!open)}
            className="w-10 h-10 rounded-full cursor-pointer border-2 border-blue-600"
          />

          {open && (
            <div className="absolute right-0 mt-2 bg-white rounded shadow-md">
              <button
                onClick={logout}
                className="px-4 py-2 text-sm text-red-600 hover:bg-gray-100 w-full text-left"
              >
                Logout
              </button>
            </div>
          )}
        </>
      )}
    </div>
  )
}
