import Link from 'next/link';

export const metadata = {
  title: 'Delete Your Lando Account',
  description: 'How to request deletion of your Lando Hypermarket account and associated personal data.',
};

export default function DeleteAccountPage() {
  const supportEmail = 'landoranchh@gmail.com';

  return (
    <main className="min-h-screen bg-white text-slate-900">
      <section className="border-b border-slate-200 bg-[#004E9A] px-5 py-12 text-white">
        <div className="mx-auto max-w-3xl">
          <p className="mb-3 text-sm font-semibold uppercase tracking-wider text-blue-100">Lando Hypermarket</p>
          <h1 className="text-3xl font-bold md:text-4xl">Delete your account</h1>
          <p className="mt-4 max-w-2xl text-base text-blue-50">
            You can delete your Lando shopping account from the app or request deletion by contacting our support team.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-3xl px-5 py-10">
        <div className="space-y-8">
          <section>
            <h2 className="text-xl font-bold">Option 1: Delete your account in the app</h2>
            <ol className="mt-3 list-decimal space-y-2 pl-6 text-slate-700">
              <li>Open Lando and sign in to the account you want to delete.</li>
              <li>Open <strong>My Account</strong>.</li>
              <li>Select <strong>Delete account</strong> and follow the confirmation steps.</li>
              <li>Type DELETE in the confirmation field and confirm the deletion.</li>
            </ol>
          </section>

          <section>
            <h2 className="text-xl font-bold">Option 2: Request deletion without signing in</h2>
            <p className="mt-3 text-slate-700">
              Email <a className="font-semibold text-[#004E9A] underline" href={`mailto:${supportEmail}?subject=Lando%20account%20deletion%20request`}>{supportEmail}</a> with the subject
              <strong> Lando account deletion request</strong>. Include the email address or phone number registered to your Lando account.
              We may contact you to verify that you own the account before processing the request. Do not send your password or payment card details.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold">What is deleted</h2>
            <p className="mt-3 text-slate-700">
              When an account deletion is completed, we disable the account, remove or anonymise its profile details and delete account-only information such as saved cart items, wishlist entries, product-view history, notifications and profile images.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold">Information we may retain</h2>
            <p className="mt-3 text-slate-700">
              We retain tax and transaction records for five years from the end of the reporting period to which they relate, as required by section 23 of Kenya’s Tax Procedures Act, or longer where an amended assessment or legal proceeding requires it. Relevant order, payment, delivery and dispute records may therefore remain during that period. Delivery addresses and contact details needed to evidence or fulfil an order may remain attached to those retained records. Other profile details are removed or anonymised, and retained records are access-restricted and not used to reactivate your shopping account.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold">Processing time and help</h2>
            <p className="mt-3 text-slate-700">
              We aim to review deletion requests promptly and will contact you if identity verification or additional information is required. For assistance, call <a className="font-semibold text-[#004E9A] underline" href="tel:+254716354589">+254 716 354 589</a> or email the address above.
            </p>
          </section>

          <div className="border-t border-slate-200 pt-6 text-sm text-slate-600">
            Read our <Link className="font-semibold text-[#004E9A] underline" href="/privacy">Privacy Policy</Link>.
            <p className="mt-2">Lando Hypermarket · Nairobi, Kenya</p>
          </div>
        </div>
      </section>
    </main>
  );
}
