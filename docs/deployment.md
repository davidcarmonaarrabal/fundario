# Deployment

How to publish your own copy of Fundario with Supabase (accounts and data) and Vercel (the website).

## 1. Supabase

1. Create a project at [supabase.com](https://supabase.com), in a European Union region.
2. Open **SQL Editor**, paste the whole of [`supabase/schema.sql`](../supabase/schema.sql) and click **Run**.
3. In the API settings, copy the project **URL** and the **publishable** (or `anon`) key.
   The `secret` or `service_role` key is not used and must never leave Supabase.
4. In **Authentication**, set the minimum password length to 8 and keep email confirmation on.

The schema also creates the `avatars` bucket and its permissions. If Supabase does not allow creating those permissions from the SQL editor, it shows a message and you have to add them in **Storage > Policies**: each person may only upload, change and delete files inside the folder named after their id.

### Updating an existing database

Run `supabase/schema.sql` again. TCGdex links, sharing, progress over time and bulk selection, friends' news and wanted cards all need the current version. Until the TCGdex columns exist, the app saves everything else and warns that the link was not saved.

## 2. Google sign-in

1. At [console.cloud.google.com](https://console.cloud.google.com), create a project and open **APIs & Services > OAuth consent screen**. Choose *External*, then fill in the app name, the support email and, under authorized domains, your website's domain and `supabase.co`.
2. In **Credentials > Create credentials > OAuth client ID**, choose *Web application*.
   Under **Authorized redirect URIs**, add the *Callback URL* shown in Supabase under **Authentication > Sign In / Providers > Google** (`https://<your-project>.supabase.co/auth/v1/callback`).
3. Copy the *client ID* and *client secret* into that same Supabase section and enable Google.
4. Publish the consent screen (take it out of "Testing") so that anyone can sign in.

Until you enable it, the "Continue with Google" button says that Google sign-in is not active yet.

## 3. GitHub and Vercel

1. Push the project to a GitHub repository.
2. In [`vercel.json`](../vercel.json), replace the Supabase address in the content security policy with your project's. Otherwise the browser blocks the connection.
3. At [vercel.com](https://vercel.com), import the repository. Vite is detected automatically.
4. Add the variables from [`.env.example`](../.env.example) and deploy.
5. With the final address, go back to Supabase > **Authentication > URL Configuration** and set it as the **Site URL** and in **Redirect URLs**.

## 4. Email

This is required before opening the app to the public. Supabase's built-in email only writes to members of your project and sends 2 messages per hour. Set up your own provider in **Authentication > SMTP Settings**.

## Before opening it to everyone

- [ ] `VITE_LEGAL_NAME` and `VITE_LEGAL_EMAIL` filled in, and the texts in `src/Legal.jsx` reviewed.
- [ ] Your own SMTP provider set up and tested with an address outside the project.
- [ ] Sign-up, Google sign-in, password recovery and account deletion tested on the published site.
- [ ] CAPTCHA enabled in Supabase if fake sign-ups start to arrive (its widget has to be added to the form).
- [ ] Backups: Supabase's free plan does not let you download them, and it pauses projects with little activity.
