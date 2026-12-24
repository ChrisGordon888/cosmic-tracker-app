import Link from 'next/link';

export default function PaymentReturn(){
    return <main className="studio-return metal-panel">
        <p className="metal-label">COSMIC Studio / Checkout</p>
        <h1>Back from checkout</h1>
        <p>Payment status is unconfirmed on this page. COSMIC checks with Stripe separately. A sandbox payment is a test only.</p>
        <h2>What happens next?</h2>
        <p>Keep any Stripe receipt and reply to Christopher in your inquiry thread with your reference. Confirm payment before trying again. Your session time is agreed separately.</p>
        <Link className="metal-button" href="/services">Return to Services →</Link>
    </main>;
}
