import { useState } from 'react'
import { supabase } from './supabaseClient'

function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)

  const handleLogin = async () => {
    setLoading(true)
    setMessage('')

    const { data, error } = await supabase.auth.signInWithPassword({
      email: email,
      password: password,
    })

    if (error) {
      setMessage('Ошибка: ' + error.message)
    } else {
      setMessage('Вход выполнен!')
    }

    setLoading(false)
  }

  return (
    <div style={{ maxWidth: 400, margin: '100px auto', textAlign: 'center' }}>
      <h2>Вход</h2>
      <input
        type="email"
        placeholder="Email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        style={{ display: 'block', margin: '10px auto', padding: 10, width: '100%' }}
      />
      <input
        type="password"
        placeholder="Пароль"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        style={{ display: 'block', margin: '10px auto', padding: 10, width: '100%' }}
      />
      <button
        onClick={handleLogin}
        disabled={loading}
        style={{ padding: '10px 30px', cursor: 'pointer' }}
      >
        {loading ? 'Загрузка...' : 'Войти'}
      </button>
      <p style={{ marginTop: 20, color: message.includes('Ошибка') ? 'red' : 'green' }}>
        {message}
      </p>
    </div>
  )
}

export default Login