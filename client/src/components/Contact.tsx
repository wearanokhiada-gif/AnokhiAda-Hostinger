export default function Contact() {
  return (
    <div className="max-w-2xl mx-auto p-6 text-gray-800">
      <h1 className="text-2xl font-bold mb-4">Contact Us – Anokhi Ada</h1>
      <p className="mb-4">
        We’re here to help! Reach out to us through email, phone, or WhatsApp.
      </p>

      <div className="space-y-4">
        <p>
          📧 <b>Email:</b>{" "}
          <a
            href="mailto:anokhiada.fashion@gmail.com"
            className="text-blue-600 underline"
          >
            anokhiada.fashion@gmail.com
          </a>
        </p>

        <p>
          📱 <b>Phone:</b>{" "}
          <a href="tel:+918789745872" className="text-blue-600 underline">
            +91 87897 45872
          </a>
        </p>

        <p>
          💬 <b>WhatsApp:</b>{" "}
          <a
            href="https://wa.me/918789745872"
            target="_blank"
            rel="noopener noreferrer"
            className="text-green-600 underline"
          >
            Chat on WhatsApp
          </a>
        </p>

        <p>
          📍 <b>Address:</b> Nayabazar Rajmahal, Sahibganj, Jharkhand <br />
          <b>Pin:</b> 816108
        </p>
      </div>
    </div>
  );
}
