import { avatarUrl } from './store.js'

// Foto de perfil redonda; sin foto, la inicial sobre un color que sale del nombre (siempre el mismo para cada persona).
const TONES = ['#5fb27c', '#f0b93a', '#7b4587', '#3f8fb5', '#d0714f', '#8a9a3b']
export default function Avatar({ profile, size = 40 }) {
  const src = avatarUrl(profile?.avatar_path)
  const name = profile?.display_name || profile?.username || '?'
  const tone = TONES[[...(profile?.username || '')].reduce((n, c) => n + c.charCodeAt(0), 0) % TONES.length]
  return (
    <span className="avatar" style={{ '--size': `${size}px`, '--tone': tone }} aria-hidden="true">
      {src ? <img src={src} alt="" width={size} height={size} loading="lazy" decoding="async" /> : <span>{[...name][0].toUpperCase()}</span>}
    </span>
  )
}
