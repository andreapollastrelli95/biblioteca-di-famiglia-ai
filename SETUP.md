# Nuova postazione
Git, GitHub CLI e Node 24. Verificare gh auth status. Clonare il repository pubblico, poi eseguire git config core.hooksPath .githooks e npm ci. Usare l'indirizzo noreply verificato di GitHub per i commit. Leggere SECURITY prima di configurare .env.local. Mai trasferire segreti attraverso Git.
Per salvare dopo revisione eseguire npm run checkpoint -- "messaggio" file1 file2 HANDOFF.md NEXT_SESSION.md. Se il controllo si ferma ispezionare git diff --cached.
