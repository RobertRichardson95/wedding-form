export default function ThankYouPage() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center text-center p-6">
      <h1 className="text-4xl font-bold mb-4">Thank You!</h1>
      <p className="text-lg max-w-xl mb-6">
        Your booking form has been submitted and your deposit has been received successfully.
      </p>
      <a
        href="/"
        className="px-6 py-3 bg-black text-white rounded-2xl hover:opacity-80 transition"
      >
        Back to Home
      </a>
    </div>
  );
}
