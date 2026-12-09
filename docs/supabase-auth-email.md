# Cadastro e envio de e-mails (Supabase Auth)

## Diagnóstico registrado

O erro exibido no cadastro era:

> Muitas tentativas em pouco tempo. Aguarde alguns minutos e tente novamente.

Nos logs de Auth do projeto Supabase conectado (`foipwtrghgyggvnkmayx`) a resposta real foi:

```text
status: 429
error_code: over_email_send_rate_limit
error: email rate limit exceeded
mail_from: noreply@mail.app.supabase.io
mail_type: confirmation
```

Ou seja: **não era o limite geral de requisições por IP**. Era o limite de envio de
e-mails do serviço embutido do Supabase. Também apareceram respostas mais curtas:

```text
429: For security purposes, you can only request this after 30 seconds.
```

Essa é a janela por endereço de e-mail (60 segundos por padrão). O Supabase ainda
limita o serviço embutido a **2 e-mails por hora por projeto**, em todos os planos.
O serviço embutido também só entrega para endereços que fazem parte da equipe da
organização; para os demais, retorna `email_address_not_authorized`.

## Correção obrigatória no painel

O código do app não consegue aumentar a cota do serviço embutido. Para o cadastro
funcionar para usuários reais, é necessário configurar um SMTP próprio.

1. Acesse **Authentication > Emails > SMTP Settings** (ou `/auth/smtp`):
   `https://supabase.com/dashboard/project/foipwtrghgyggvnkmayx/auth/smtp`
2. Ative **Enable Custom SMTP** e preencha:
   - **Host**: informado pelo provedor (ex.: `smtp.resend.com`, `smtp-relay.brevo.com`).
   - **Port**: `587` (STARTTLS) ou `465` (SSL), conforme o provedor.
   - **Username** e **Password**: credenciais SMTP do provedor.
   - **Sender email**: um endereço do domínio verificado no provedor
     (ex.: `no-reply@seudominio.com`).
   - **Sender name**: `School Cables Connect`.
3. Salve. Ao ativar o SMTP pelo painel, o limite de e-mails passa para
   **30 e-mails por hora**. Ajuste em **Authentication > Rate Limits**:
   `https://supabase.com/dashboard/project/foipwtrghgyggvnkmayx/auth/rate-limits`
   - **Emails per hour**: use um valor compatível com o provedor.
   - Se configurar via Management API, defina também `rate_limit_email_sent`;
     caso contrário o limite continua em 2/hora.
4. Mantenha **Confirm email** ligado em
   **Authentication > Sign In / Providers > Email**. Não desative a confirmação
   de e-mail para contornar o limite.
5. Em **Authentication > URL Configuration**, confirme:
   - **Site URL**: URL de produção do app.
   - **Redirect URLs**: inclua a URL de produção e, para desenvolvimento,
     `http://localhost:3000/login` (ou a porta usada).

## Proteções que continuam ativas

- Confirmação de e-mail obrigatória.
- RLS em `profiles` e `user_roles`; o cliente não insere perfil nem cargo.
- Gatilho `on_auth_user_created_netschool` cria o perfil e atribui o cargo
  `teacher` (Visualizador) atomicamente, sem sobrescrever cargos existentes.
- O frontend não faz retry automático nem chamadas duplicadas de cadastro.

## Como validar

1. Crie uma conta real e confira a caixa de entrada/spam.
2. Em **Authentication > Logs**, procure `mail.send` com o destinatário correto.
3. Não deve aparecer `over_email_send_rate_limit` em um cadastro normal.
4. Se aparecer `email_address_not_authorized`, o SMTP próprio ainda não está ativo.
5. Aguarde 60 segundos antes de clicar em “Reenviar e-mail de confirmação”.
