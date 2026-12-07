# RoGo Backup & Restore Guide

This guide explains how to preserve the RoGo source code and restore the website if the current Hosting site is unavailable.

## 1. What is already protected

- The GitHub repository is the main version-controlled copy of the application source code.
- The live website is hosted separately by Firebase Hosting.
- GitHub source-code history does **not** automatically back up Firebase user accounts or Firestore records.

Repository: https://github.com/musharafsial140/online-rishta-earning
Live site: https://online-rishta-earning.web.app
Firebase project ID: `online-rishta-earning`

## 2. Keep an offline source-code copy

On a computer or Android device with Git installed, run:

```bash
git clone https://github.com/musharafsial140/online-rishta-earning.git
cd online-rishta-earning
git pull
```

To make a ZIP copy of the downloaded repository, go to the parent folder and run:

```bash
zip -r RoGo-source-backup.zip online-rishta-earning -x '*/.git/*' '*/node_modules/*' '*/.firebase/*'
```

Keep at least two copies, such as one on the phone and one on a separate drive. Make a fresh copy after important changes.

## 3. Restore the website from source

1. Install Node.js, npm, and the Firebase CLI on a trusted computer.
2. Extract or clone this repository.
3. Sign in to the Firebase account that owns project `online-rishta-earning`:
   `firebase login`
4. From the repository folder, confirm the selected project:
   `firebase use online-rishta-earning`
5. Install the project dependencies if needed:
   `npm install`
6. Review the Firebase configuration and security rules before deployment.
7. Deploy Hosting and Firestore rules:
   `npm run deploy`

The deploy command can change the live website and Firestore security rules. Only run it after reviewing the code and confirming the correct Firebase project.

## 4. Firebase data is a separate backup

A source-code ZIP does not contain:
- Firebase Authentication user accounts or passwords
- Firestore profiles, complaints, or other database records
- Firebase project ownership, billing settings, or secret credentials

Do not assume these records can be recovered from GitHub. Arrange and test a separate Firestore data export/backup and an appropriate Authentication recovery plan in the Firebase project. Check current Firebase pricing and backup requirements first; some managed export/backup options require billing to be enabled. Do not enable a paid plan without the owner's explicit approval.

Never put service-account JSON files, private keys, passwords, recovery codes, or other secrets in this repository, a ZIP shared publicly, or a chat.

## 5. Important recovery limits

- A source backup can rebuild the application files, but it cannot recreate missing user data.
- Restoring Hosting does not automatically restore Authentication users or Firestore documents.
- Keep access to the original Google/Firebase account and GitHub account secure.
- Test the restore process using a separate test project before relying on it for production.

## 6. Project details to keep in a private note

- GitHub repository: https://github.com/musharafsial140/online-rishta-earning
- Firebase project ID: `online-rishta-earning`
- Hosting URL: https://online-rishta-earning.web.app

Do not write passwords or private keys in this note.
