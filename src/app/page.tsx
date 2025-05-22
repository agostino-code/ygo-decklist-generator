'use client'

import React, { useRef, useState } from "react";

export default function Home() {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const ydkeInputRef = useRef<HTMLInputElement>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    const file = fileInputRef.current?.files?.length
      ? fileInputRef.current.files[0]
      : null;
    const ydkeLink = ydkeInputRef.current?.value || "";

    if (!file && !ydkeLink) {
      e.preventDefault();
      alert("Please upload a YDK file or enter a YDKE link.");
      return;
    }

    setIsSubmitting(true);

    // Use fetch to POST and trigger download manually
    e.preventDefault();
    const formData = new FormData(e.currentTarget);

    const response = await fetch("/api/ydktopdf", {
      method: "POST",
      body: formData,
    });

    if (response.ok) {
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "decklist.pdf";
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } else {
      alert("Failed to generate PDF.");
    }

    setIsSubmitting(false);
  };


  return (
    <div className="flex flex-col items-center justify-center min-h-screen p-4">
      <h1 className="text-4xl mt-4 font-bold mb-4">YDK to Official Deck List</h1>
      <p className="text-lg mb-8">Convert your YDK to PDF Deck List.</p>
      {/* <Image
        src="/images/ydk-to-pdf.png"
        alt="YDK to PDF"
        width={500}
        height={500}
        className="mb-8"
      /> */}
      <button
        className="mb-6 bg-green-600 text-white py-2 px-4 rounded hover:bg-green-700 transition"
        onClick={() => window.open('https://ygoprodeck.com/deckbuilder/', '_blank')}
        type="button"
      >
        Open Deck Builder
      </button>
      <p className="text-sm text-gray-400 mb-4">
        Compatible with YDK files from YGOPRO, DuelingBook and EdoPro.
      </p>
      <div className="w-full max-w-md bg-white rounded shadow p-6 mb-8">
        <form
          action="/api/ydktopdf"
          method="POST"
          encType="multipart/form-data"
          className="flex flex-col gap-4"
          onSubmit={handleSubmit}
        >
          <label className="block text-sm font-medium text-gray-700 mb-1">
            First Name
            <input
              type="text"
              name="firstname"
              placeholder="Enter your first name"
              className="mt-1 block w-full rounded border border-gray-300 p-2"
            />
          </label>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Last Name
            <input
              type="text"
              name="lastname"
              placeholder="Enter your last name"
              className="mt-1 block w-full rounded border border-gray-300 p-2"
            />
          </label>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Card Game ID
            <input
              type="text"
              name="cardgameid"
              placeholder="Enter your card game ID"
              className="mt-1 block w-full rounded border border-gray-300 p-2"
            />
          </label>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Country
            <input
              type="text"
              name="country"
              placeholder="Enter your country"
              className="mt-1 block w-full rounded border border-gray-300 p-2"
            />
          </label>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Event Name
            <input
              type="text"
              name="eventname"
              placeholder="Enter the event name"
              className="mt-1 block w-full rounded border border-gray-300 p-2"
            />
          </label>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Event Date
            <input
              type="date"
              name="eventdate"
              className="mt-1 block w-full rounded border border-gray-300 p-2"
            />
          </label>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Upload YDK File
            <input
              type="file"
              name="file"
              accept=".ydk"
              ref={fileInputRef}
              className="mt-1 block w-full text-sm text-gray-600"
            />
          </label>
          <div className="text-center text-gray-500">or</div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Insert ydke link
            <input
              type="url"
              name="ydkeLink"
              placeholder="ydke://..."
              ref={ydkeInputRef}
              className="mt-1 block w-full rounded border border-gray-300 p-2"
            />
          </label>
          <button
            type="submit"
            className="bg-blue-600 text-white py-2 px-4 rounded hover:bg-blue-700 transition disabled:bg-gray-400 disabled:cursor-not-allowed"
            disabled={isSubmitting}
          >
            Convert YDK to PDF
          </button>
        </form>
      </div>

      <footer className="text-center w-full p-4 bg-gray-100 rounded shadow mt-8">
        <p className="text-sm text-gray-500 mt-4">
          This tool is for educational purposes only.
        </p>
        <p className="text-sm text-gray-500">
          &copy; 2025 Albanian Team. All rights reserved.
        </p>
        <p className="text-sm text-gray-500">
          Made with ❤️ by{" "}
          <a
            href="https://agostinocesarano.it"
            target="_blank"
            rel="noopener noreferrer"
            className="text-blue-600 hover:underline"
          >
            Agostino Cesarano
          </a>
        </p>
      </footer>
    </div>
  );
}