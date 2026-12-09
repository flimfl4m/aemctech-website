# Looking after the website

Everything here happens at **aemctech.com/admin/**. It works on a computer, a tablet or a phone. The pictures show sample data.

## Signing in

The first time only, the admin asks for a **setup token**. It is in the file `private/state/setup-token.txt` on the server; your web agency can send it to you. Type it with your name, your email and a password of at least 12 characters. The token then stops working.

![Setting up the admin](admin-guide/01-setup.webp)

After that, sign in with your email and password. If you forget the password, choose **Forgot your password?** and use the link in the email within 30 minutes. You are signed out after 30 minutes without doing anything.

The **Dashboard** shows new orders and enquiries first. If it says "Static publishing: not available", the site still works, but tell your web agency.

![The dashboard](admin-guide/02-dashboard.webp)

## Products

![The list of products](admin-guide/03-products.webp)

**To add one:** choose **Add product**, fill in the name, the line and a one-sentence summary, then **Save draft**. A draft is not on the website. Add pictures under **Media**, then choose **Publish**. The message at the bottom right says where the page is.

**To change one:** click its name, change what you need, then **Save changes**. The website follows at once.

![Editing a product](admin-guide/04-product.webp)

### Price

Leave **Sold online** off and the website shows "Request a Quote". Switch it on and type a price in US dollars, and customers can put the product in their cart. A sale price must be lower than the price; the old price is then shown crossed out. The page shows exactly how it will read.

![The price tab](admin-guide/05-price.webp)

### Specifications and the drawing

Specifications are groups of rows: a label and a value. The menu next to a row, **Not in the schematic**, lets you send that value to the drawing on the product's page. Choose "Weight", for example, and the drawing's label shows that weight. The drawing underneath shows the result as you type.

For a big table, copy the cells in your spreadsheet and paste them into the first cell of a table here.

![Specifications](admin-guide/06-specifications.webp)

### Pictures and documents

Drop pictures on the box, or choose them: JPEG, PNG or WebP, up to 8 MB each. Describe each picture in a few words for people who cannot see it. The main picture has a blue frame.

![Pictures](admin-guide/07-media.webp)

Documents are PDFs up to 25 MB, each with a title.

![Documents](admin-guide/08-documents.webp)

### Removing a product

Choose **Move to Trash**. It leaves the website immediately. To bring it back, open **Trash** and choose **Restore**. Only an owner can delete it permanently. Past orders keep their own copy of the name and price.

### The order on the page

In the list, choose a line. Then drag the rows, or use the arrows. **Product lines** does the same for the lines themselves, and holds their introduction texts and which drawing their products use.

![Product lines](admin-guide/09-lines.webp)

## News

**Add post**, write the title and the text, **Save draft**, add a cover picture, then **Publish**. The preview beside the text shows how it will look.

![A news post](admin-guide/10-news.webp)

## Orders

An order on the website is a **request**. Nothing has been charged. You get an email, and the order appears here.

1. Open it and check the items and the address.
2. Choose **Reply by email** to confirm availability, shipping, taxes and how to pay.
3. Move the **Status** along as you go: confirmed, invoiced, paid, shipped, completed. Choose **Save**.

The note is only for you. **Export CSV** on the list gives you a spreadsheet.

![An order](admin-guide/11-order.webp)

## Enquiries

Messages from the contact and quote forms. Reply by email, then choose **Mark handled**. Old enquiries are deleted after 24 months; an owner can change that under **Settings**.

![An enquiry](admin-guide/12-enquiry.webp)

## People

Owners can add users. An **editor** manages products, news, orders and enquiries. An **owner** can also manage users, subscribers and settings, and delete things permanently. New users choose their own password the first time they sign in. When someone leaves, choose **Switch off**.

![Users](admin-guide/13-users.webp)
