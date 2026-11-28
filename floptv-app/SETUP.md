# FlopTV — Setup

## 1. Variáveis de ambiente

Já está em `.env.local`:

```
NEXT_PUBLIC_SUPABASE_URL=https://haicblltzllhfgnwbtfx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=sb_publishable_xOzU7KNJLv-QzXHBTlL40A_oP5buUHB
```

## 2. Habilitar Realtime no Supabase

No Dashboard → Database → Replication:

Ative as tabelas:
- `stream_config`
- `playlist_items`
- `chat_messages`
- `like_totals`
- `lower_thirds`

## 3. Tornar o usuário admin

Depois de criar a conta `equipefloptv@gmail.com` (ou a que você quiser):

```sql
update public.profiles
set is_admin = true
where id = (select id from auth.users where email = 'equipefloptv@gmail.com');
```

Se o perfil ainda não existir (primeiro login):

```sql
insert into public.profiles (id, username, display_name, is_admin)
select id, 'equipefloptv', 'equipefloptv', true
from auth.users
where email = 'equipefloptv@gmail.com'
on conflict (id) do update set is_admin = true;
```

## 4. Rodar o projeto

```bash
cd floptv-app
npm install
npm run dev
```

Abra http://localhost:3000

## O que já está funcionando

- Player sincronizado (Modo TV server-authoritative)
- Chat em tempo real
- Ranking de curtidas (estrutura pronta)
- Auth (login / cadastro)
- Painel Admin básico:
  - Configurar YouTube
  - Ao vivo / Modo TV / Auto-repeat
  - Começar do início (para todos)
  - Intervalo (pausar para todos)

## Próximos passos (em andamento)

- Playlist completa + medição de duração
- Programação (grade)
- GC — Gerador de Caracteres
- Upload de vídeo
- Estatísticas
- Curtidas no player (toque para curtir)
