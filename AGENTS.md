<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- Keep demonstration entry state in a browser-only provider with a sessionStorage flag; it is presentation navigation, never authentication, and must not modify data operations or store credentials.
- Certification result is computed by evaluateCertification: FAIL beats PENDENTE beats PASS; an unconfigured limit or missing measurement is PENDENTE, never approved (user rule: no invented/assumed limits).
- Uniqueness of codes (case-insensitive) and switch management IP is enforced by DB unique indexes; UI maps them to friendly messages in src/lib/db.ts.
