export default function Footer() {
  return (
    <footer className="bg-surface border-t border-border py-8 mt-12">
      <div className="container mx-auto px-4 text-center text-text/70">
        <p>&copy; {new Date().getFullYear()} Sole Style. All rights reserved.</p>
      </div>
    </footer>
  );
}