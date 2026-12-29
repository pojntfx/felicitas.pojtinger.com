---
title: Interim RSA-4096 Token2 OpenPGP and SSH Setup Before PQC Hardware
date: 2026-12-14T23:51:01+01:00
updated: 2026-12-14T23:51:01+01:00
excerpt: Set up a Token2 card with RSA-4096 OpenPGP keys, GnuPG SSH authentication, public-key exports, and offline recovery.
header: ./static/header.webp
headerAlt: |
  "OpenPGP card 2.0" by Werner Koch, CC BY-SA 4.0, via Wikimedia Commons
keywords:
  - token2
  - openpgp
  - gnupg
  - ssh
  - rsa-4096
  - smartcard
draft: true
fallback: true
sites:
  matrix:
    languages: "**"
---

> - Now: post-quantum transport and phishing-resistant authentication with the classical smartcard. The SSH login stays hard to phish, and recorded sessions stay safe from store-now-decrypt-later attacks.
> - The authentication chain: `ssh` and `sshd` negotiate `mlkem768x25519-sha256`. Then GnuPG's SSH agent asks the classical smartcard to sign the authentication challenge. The server trusts the classical key.
> - The pending action: keep the classical card until OpenPGP smartcards with post-quantum cryptography (PQC) support exist. Then generate a PQC authentication key, add it to the server, and remove the old classical authentication keys from `authorized_keys`. PQC transport protects confidentiality only.

- Use two Token2 cards. Repeat this procedure for the primary and secondary cards.
- Insert one card.
- Check that no existing OpenPGP data is needed. The factory reset erases all OpenPGP keys and data.
- Open the working directory:

```bash
cd ~/Downloads
```

- Start the card editor:

```bash
gpg --card-edit
```

- At the `gpg/card>` prompt, run:

```text
admin
factory-reset
```

- Confirm both warnings. Enter `yes` when requested.
- Run `quit`.
- Reconnect the card if GnuPG requests it.
- Check the card:

```bash
gpg --card-status
```

- The factory-reset OpenPGP PINs are:
  - User PIN: `123456`
  - Admin PIN: `12345678`
- Open the card editor again:

```bash
gpg --card-edit
```

- Enable admin commands and open the PIN menu:

```text
admin
passwd
```

- Select `1` to change the User PIN.
- Enter `123456` as the current PIN.
- Enter and confirm the new User PIN.
- Select `3` to change the Admin PIN.
- Enter `12345678` as the current Admin PIN.
- Enter and confirm the new Admin PIN.
- Optional: select `4` to set a Reset Code for User PIN recovery.
- Select `Q`.
- At the `gpg/card>` prompt, run:

```text
key-attr
```

- Complete all three prompts:
  - Signature key: select `1` for RSA, then enter `4096`.
  - Encryption key: select `1` for RSA, then enter `4096`.
  - Authentication key: select `1` for RSA, then enter `4096`.
- Run `quit`.
- Verify the attributes:

```bash
gpg --card-status
```

- Check for:

```text
Key attributes ...: rsa4096 rsa4096 rsa4096
```

- Open the card editor again:

```bash
gpg --card-edit
```

- Generate the keys:

```text
admin
generate
```

- Answer `n` to `Make off-card backup of encryption key? (Y/n)`.
- Confirm replacement if GnuPG asks about existing keys.
- Enter `1y` for the expiry.
- Enter this identity:
  - Real name: `Felicitas Pojtinger`
  - Email: `felicitas@pojtinger.com`
  - Comment: `Personal key on my home Token2 smartcard`
- Select `O` to confirm.
- Enter the OpenPGP PINs when requested.
- Run `quit` after generation finishes.
- Copy the full 40-character fingerprint from the `pub` output.
- Use that fingerprint instead of `PASTE_THE_FULL_FINGERPRINT_HERE` below.
- Export the OpenPGP public certificate:

```bash
gpg --armor --export PASTE_THE_FULL_FINGERPRINT_HERE > fels-token2-smartcard-home.asc
```

- Export the SSH authentication public key:

```bash
gpg --export-ssh-key PASTE_THE_FULL_FINGERPRINT_HERE > fels-token2-smartcard-home.pub
```

- Enable GnuPG’s SSH agent:

```bash
grep -qxF 'enable-ssh-support' ~/.gnupg/gpg-agent.conf || printf '%s\n' 'enable-ssh-support' >> ~/.gnupg/gpg-agent.conf
gpgconf --kill gpg-agent
```

- Configure the current shell:

```bash
export SSH_AUTH_SOCK="$(gpgconf --list-dirs agent-ssh-socket)"
```

- Preserve that setting for future Bash shells:

```bash
grep -qxF 'export SSH_AUTH_SOCK="$(gpgconf --list-dirs agent-ssh-socket)"' ~/.bashrc || printf '%s\n' 'export SSH_AUTH_SOCK="$(gpgconf --list-dirs agent-ssh-socket)"' >> ~/.bashrc
```

- Detect the card and check the agent:

```bash
gpg --card-status
ssh-add -L
```

- Check that the agent exposes the RSA-4096 key:

```bash
ssh-add -L | ssh-keygen -lf -
```

- Configure GPG to use your name and sign all commits and tags:

```bash
git config --global user.name "Felicitas Pojtinger"
git config --global user.email "felicitas@pojtinger.com"
git config --global gpg.format openpgp
git config --global commit.gpgsign true
git config --global tag.gpgsign true
```

- Install the single line from `fels-token2-smartcard-home.pub` in the target user’s `~/.ssh/authorized_keys` file.
- For user `pojntfx`, use `/home/pojntfx/.ssh/authorized_keys`, not `/root/.ssh/authorized_keys`.
- Test the connection:

```bash
ssh -o PreferredAuthentications=publickey -o PasswordAuthentication=no pojntfx@vsock/3
```

- Enter the OpenPGP User PIN when requested.
- Upload the public OpenPGP certificate to keys.openpgp.org:

```bash
gpg --keyserver hkps://keys.openpgp.org --send-keys PASTE_THE_FULL_FINGERPRINT_HERE
```

- Complete the email verification.
- Construct the public certificate URL:

```text
https://keys.openpgp.org/vks/v1/by-fingerprint/PASTE_THE_FULL_FINGERPRINT_HERE
```

- This endpoint returns the ASCII-armored public certificate.
- Do not use the `/verify/...` URL on the card.
- Open the card editor:

```bash
gpg --card-edit
```

- Store the public certificate URL:

```text
admin
url
```

- Enter the complete `by-fingerprint` URL.
- Run `quit`.
- Verify the stored URL:

```bash
gpg --card-status
```

- Check the `URL of public key` line.
- To import the public certificate on another machine, insert the card and run:

```bash
gpg --card-edit
```

- At the `gpg/card>` prompt, run:

```text
fetch
quit
```

- The card stores only the URL. Keep the public certificate available at that URL.
- Add `fels-token2-smartcard-home.asc` through the OpenPGP or GPG key settings on GitHub and Forgejo/Codeberg.
- Add `fels-token2-smartcard-home.pub` through the SSH key settings on GitHub, Tangled, and Forgejo/Codeberg as an _authentication_ key, not a signing key.

> The RSA-4096 keys are classical, not post-quantum. Use the SSH keys for authentication only. The classical OpenPGP keys are not safe for GPG signing after RSA-4096 breaks or for GPG encryption. If you add the OpenPGP keys to keyservers, attackers can store GPG-encrypted data now and decrypt it later.

- Do not upload the SSH `.pub` file to OpenPGP keyservers.
- Print this revocation certificate for offline backup:

```text
~/.gnupg/openpgp-revocs.d/PASTE_THE_FULL_FINGERPRINT_HERE.rev
```

- Store the printed certificate separately from the card. Do not publish it.
- The public output files are:
  - `fels-token2-smartcard-home.asc`
  - `fels-token2-smartcard-home.pub`
- Repeat the procedure for the second card. Use `-mobile` and `-home` filenames and distinct card comments.
- Enrol at least two hardware keys on every service every time. Enrol both the primary and secondary keys.
- Hardware private keys cannot be exported or backed up. The second enrolled hardware key is the backup.
- For the GNOME Boxes guest setup, see [Forward GPG and SSH Agents Into a GNOME Boxes VM](../forwarding/).
