---
title: Forward GPG and SSH Agents Into a GNOME Boxes VM
date: 2026-12-15
updated: 2026-12-15
excerpt: Use OpenSSH socket forwarding and VSOCK to share an OpenPGP smartcard with a Fedora guest.
header: ./static/header.webp
headerAlt: |
  "A bunch of blue wires connected to each other" by Scott Rodgerson on Unsplash
keywords:
  - gnome-boxes
  - gpg
  - openpgp
  - ssh
  - smartcard
  - vsock
draft: true
fallback: true
sites:
  matrix:
    languages: "**"
---

- Full setup for a GNOME Boxes VM with a GNOME OS host, Fedora 45 guest, `pojntfx@vsock/3`, and guest port `3080`.

- Other standardized alternatives: FIDO2 SSH and PIV SSH

- Host: configure `gpg-agent` for current and future Bash shells:

```bash
grep -qxF 'enable-ssh-support' ~/.gnupg/gpg-agent.conf || printf '%s\n' 'enable-ssh-support' >> ~/.gnupg/gpg-agent.conf

grep -qxF 'export SSH_AUTH_SOCK="$(gpgconf --list-dirs agent-ssh-socket)"' ~/.bashrc || printf '%s\n' 'export SSH_AUTH_SOCK="$(gpgconf --list-dirs agent-ssh-socket)"' >> ~/.bashrc

export SSH_AUTH_SOCK="$(gpgconf --list-dirs agent-ssh-socket)"
```

- Host: restart the agent with all required sockets:

```bash
gpgconf --kill gpg-agent
systemctl --user enable --now gpg-agent.socket gpg-agent-extra.socket gpg-agent-ssh.socket
gpg --card-status
ssh-add -L
test -S "$(gpgconf --list-dirs agent-extra-socket)" && printf '%s\n' 'GPG extra socket ready'
```

- Guest: allow SSH to replace stale forwarding sockets:

```bash
printf '%s\n' 'StreamLocalBindUnlink yes' | sudo tee /etc/ssh/sshd_config.d/50-agent-forwarding.conf
sudo sshd -t
sudo systemctl reload sshd
```

- Host: import both published OpenPGP certificates into the guest:

```bash
curl -fsSL https://github.com/pojntfx.gpg | ssh pojntfx@vsock/3 'gpg --import'
```

- Host: stop the guest’s local agent and mask it permanently:

```bash
ssh pojntfx@vsock/3 'systemctl --user stop gpg-agent.socket gpg-agent-ssh.socket gpg-agent.service; systemctl --user mask gpg-agent.service gpg-agent.socket gpg-agent-ssh.socket'
```

- Guest: make the GnuPG runtime socket directory persistent:

```bash
mkdir -p ~/.config/user-tmpfiles.d
printf '%s\n' 'd %t/gnupg 0700' > ~/.config/user-tmpfiles.d/gnupg.conf
systemctl --user restart systemd-tmpfiles-setup.service
```

- Host: determine the socket paths and open the primary forwarded session:

```bash
GPG_LOCAL="$(gpgconf --list-dirs agent-extra-socket)"
GPG_REMOTE="$(ssh pojntfx@vsock/3 gpgconf --list-dirs agent-socket)"
SSH_LOCAL="$(gpgconf --list-dirs agent-ssh-socket)"
SSH_REMOTE="/run/user/$(ssh pojntfx@vsock/3 id -u)/gnupg/S.gpg-agent.host-ssh"

ssh -t \
  -o ExitOnForwardFailure=yes \
  -R "$GPG_REMOTE:$GPG_LOCAL" \
  -R "$SSH_REMOTE:$SSH_LOCAL" \
  -L "localhost:3080:localhost:3080" \
  pojntfx@vsock/3 \
  "export SSH_AUTH_SOCK='$SSH_REMOTE'; exec bash -l"
```

- Guest: configure additional Bash shells to use the forwarded SSH agent:

```bash
grep -qxF 'export SSH_AUTH_SOCK="/run/user/$(id -u)/gnupg/S.gpg-agent.host-ssh"' ~/.bashrc || printf '%s\n' 'export SSH_AUTH_SOCK="/run/user/$(id -u)/gnupg/S.gpg-agent.host-ssh"' >> ~/.bashrc

source ~/.bashrc
```

- Guest: configure Git to use your identity and sign all commits and tags:

```bash
git config --global user.name "Felicitas Pojtinger"
git config --global user.email "felicitas@pojtinger.com"
git config --global gpg.format openpgp
git config --global commit.gpgsign true
git config --global tag.gpgsign true
```

- Guest: either pin a specific signing key with `git config --global user.signingkey <FINGERPRINT>` (find the right one) or use the wrapper below:

```bash
mkdir -p ~/.local/bin
cat > ~/.local/bin/gpg-default.sh <<'EOF'
#!/usr/bin/env bash
set -euo pipefail

configured=""
if ! configured="$(git config --get user.signingkey 2>/dev/null)"; then
  configured=""
fi

if [ -n "${configured//[[:space:]]/}" ]; then
  exec gpg "$@"
fi

args=("$@")
forwarded=()
index=0
while [ "$index" -lt "${#args[@]}" ]; do
  arg="${args[index]}"
  case "$arg" in
    -u|--local-user)
      index=$((index + 1))
      ;;
    --local-user=*)
      ;;
    -*)
      if [[ "$arg" != --* && "$arg" == *u* ]]; then
        without_user="${arg/u/}"
        if [ "$without_user" != "-" ]; then
          forwarded+=("$without_user")
        fi
        index=$((index + 1))
      else
        forwarded+=("$arg")
      fi
      ;;
    *)
      forwarded+=("$arg")
      ;;
  esac
  index=$((index + 1))
done

exec gpg "${forwarded[@]}"
EOF
chmod +x ~/.local/bin/gpg-default.sh
git config --global gpg.program ~/.local/bin/gpg-default.sh
```

- Guest: test GPG signing with `gpg --sign`.
- Guest: test SSH authentication with `ssh -T git@github.com`.

- Host: open additional guest terminals normally:

```bash
ssh pojntfx@vsock/3
```

- Host: access guest port `3080` at [http://localhost:3080](http://localhost:3080).

- Keep the primary forwarded session open. All additional guest terminals depend on it.
- For the Token2 card setup, see [Interim RSA-4096 Token2 OpenPGP and SSH Setup Before PQC Hardware](../hardware/).
