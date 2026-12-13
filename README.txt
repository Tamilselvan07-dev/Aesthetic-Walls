AESTHETIC WALLS - SETUP

1. Add the client's WhatsApp number in config.js.
2. Open index.html to run in demo mode. admin.html also opens without login
   (changes are saved only in that browser).
3. To go live with Supabase:
   a. Create a project at supabase.com.
   b. In setup.sql, replace the email with the client's email, then run it in the SQL Editor.
   c. Under Authentication > Users, add the client's email and password.
      Turn off "Allow new users to sign up".
   d. Put the Project URL and anon/publishable key in config.js.
   e. Log in at admin.html and click "Add the starter posters".
4. Drag and drop the folder into Netlify. The admin page is yoursite/admin.html

Note: the pictures in images/ were cropped from screenshots, so they are low quality.
Get the original files from the client and upload them from the admin page.
