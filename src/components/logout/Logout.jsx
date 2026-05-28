import { supabase } from './supabaseClient'

function Logout() {
  const handleLogout = async () => {
    await supabase.auth.signOut()
    alert('Вы вышли!')
  }

  return (
    <button onClick={handleLogout} style={{ padding: '10px 20px' }}>
      Выйти
    </button>
  )
}

export default Logout