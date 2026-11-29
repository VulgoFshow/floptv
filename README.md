# FlopTV

TV online com sincronização em tempo real (Modo TV).

## Como rodar

```bash
npm install
npm run dev
```

Abra http://localhost:3000

## Deploy (Vercel)

1. Suba este projeto no GitHub
2. Importe no Vercel
3. Configure as variáveis de ambiente:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`

## Setup no Supabase

Veja o arquivo `SETUP.md` para:
- Habilitar Realtime nas tabelas
- Tornar um usuário admin

## Funcionalidades atuais

- Player sincronizado (server-authoritative)
- Chat ao vivo
- Ranking de curtidas
- Login / Cadastro
- Painel Admin (transmissão, modo TV, intervalo, reiniciar para todos)
- Página de Programação

## Próximos

- Playlist completa
- Gerador de Caracteres (GC)
- Upload de vídeo
- Estatísticas
