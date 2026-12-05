# Local patches (auto-applied at deploy time)

This folder holds patches that are NOT committed into the source tree.
`main` always stays identical to upstream (maillab/cloud-mail), so updating
(Sync fork / merging upstream) can never conflict with a patch.

The deploy workflow (.github/workflows/deploy-cloudflare.yml) runs
`bash patches/apply.sh` right after checkout, before building:

- If a patch's marker is already in the source, it is skipped.
- If a patch no longer applies to a new upstream version, the script fails,
  the deploy stops, and production keeps the previous version.
  Fix = adapt the .patch file to the new upstream code, push, re-run deploy.

## subdomain-register.patch

Adds optional subdomain registration to cloud-mail (based on v3.6.1):

- Registration / add-account / admin add-user domain checks and the role
  domain-permission checks accept any subdomain of a configured domain,
  but ONLY when the Worker variable `subdomain_register` is exactly `true`.
- Variable unset or any other value = behavior 100% identical to upstream.
- The login/register/add-account domain dropdowns become typeable
  (custom suffix such as `@mail.oopp.si`) when the switch is on.
- Receiving for subdomains already works via wildcard MX records.
- Sending FROM a subdomain address to external recipients still needs that
  subdomain verified in Resend (resend_tokens is keyed by exact domain).

To disable the feature: remove the `subdomain_register` variable (or set it
to anything but `true`). No code change or rebuild needed.
To remove the patch entirely: delete its apply_patch line in apply.sh (or
this whole folder) and the workflow step.
