export default function ThankYouPage() {
  return (
    <div className="max-w-2xl mx-auto py-20 px-6 text-center">
      <h1 className="text-4xl font-semibold mb-4">Thank You!</h1>
      <p className="text-lg mb-6">
        Your booking form has been received and your 20% deposit has been successfully paid.
      </p>
      <p>
        We’ll be in touch soon to confirm the next steps and finalise your details.
      </p>
      <a
        href="/"
        className="inline-block mt-10 px-6 py-3 bg-black text-white rounded-2xl hover:bg-gray-800"
      >
        Return to Homepage
      </a>
    </div>
  );
}
