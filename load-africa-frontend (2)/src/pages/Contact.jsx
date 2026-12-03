import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Truck, Mail, MessageSquare, MapPin, Building, Phone, ArrowLeft
} from 'lucide-react';

export default function Contact() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-white text-slate-900 font-sans overflow-x-hidden relative selection:bg-amber-500 selection:text-slate-950">

      <Navbar />

      {/* Hero Header Area with Atmospheric Truck Shadow Background */}
      <div className="relative z-10 w-full overflow-hidden bg-[#070b14] text-white border-b border-slate-800 py-14 lg:py-20 mt-16">
        {/* Full-width High-Impact Truck Backdrop */}
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          <img 
            src="https://images.unsplash.com/photo-1519003722824-194d4455a60c?w=2000&auto=format&fit=crop&q=85" 
            alt="Customer Support & Transport Operations" 
            className="w-full h-full object-cover object-[center_40%] opacity-55 filter brightness-105 contrast-125 scale-105" 
          />
          {/* Multi-directional Shadow Vignette */}
          <div className="absolute inset-0 bg-[#070b14]/60"></div>
          <div className="absolute inset-0 bg-gradient-to-r from-[#070b14]/95 via-[#070b14]/75 to-[#070b14]/50"></div>
          <div className="absolute inset-0 bg-gradient-to-t from-[#070b14] via-transparent to-[#070b14]/80"></div>
          {/* Ambient amber warmth accent */}
          <div className="absolute top-1/3 left-10 w-[30rem] h-[30rem] bg-amber-500/15 rounded-full blur-3xl pointer-events-none"></div>
        </div>

        <main className="relative z-10 max-w-4xl mx-auto px-6 text-left space-y-4">
          <button 
            onClick={() => navigate('/')}
            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-900/80 backdrop-blur-md border border-slate-700/80 text-slate-300 hover:text-white transition-colors text-xs font-bold uppercase tracking-wider mb-2 shadow-md"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Home
          </button>
          
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-950/80 border border-amber-500/40 text-[#EF9A30] text-xs font-bold uppercase tracking-wider backdrop-blur-md shadow-lg">
              <span className="h-2 w-2 rounded-full bg-amber-400 animate-ping"></span>
              <span>24/7 Dedicated Support · Deliveries all over South Africa</span>
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black text-white leading-tight uppercase tracking-tight drop-shadow-[0_4px_16px_rgba(0,0,0,0.9)]">
              GET IN <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-400 via-amber-300 to-yellow-500">TOUCH</span>
            </h1>

            <p className="text-sm sm:text-base text-slate-200 font-medium leading-relaxed max-w-2xl drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)]">
              For cargo bookings, driver matching, tracking assistance, and dispute resolutions, our team is available 24/7 across South Africa.
            </p>
          </div>
        </main>
      </div>

      {/* Main Content Area */}
      <main className="max-w-4xl mx-auto px-6 py-14 text-left space-y-6">

        {/* Stack of cards */}
        <div className="space-y-4">
          {/* Card 1: WhatsApp */}
          <div className="bg-white border border-slate-200/80 p-6 rounded-2xl flex items-center gap-5 shadow-xs">
            <div className="h-12 w-12 rounded-full border border-[#25D366]/20 text-[#25D366] flex items-center justify-center shrink-0 bg-emerald-50/10">
              <MessageSquare className="h-5 w-5 fill-current" />
            </div>
            <div>
              <h4 className="font-extrabold text-sm text-slate-950">WhatsApp Support</h4>
              <p className="text-xs text-slate-500 font-bold mt-0.5">063 931 6677 — tracking, bookings & disputes</p>
            </div>
          </div>

          {/* Card 2: Email */}
          <div className="bg-white border border-slate-200/80 p-6 rounded-2xl flex items-center gap-5 shadow-xs">
            <div className="h-12 w-12 rounded-full border border-amber-500/20 text-[#f99c00] flex items-center justify-center shrink-0 bg-amber-50/10">
              <Mail className="h-5 w-5" />
            </div>
            <div>
              <h4 className="font-extrabold text-sm text-slate-950">Email</h4>
              <a href="mailto:support@loadafrica.app" className="text-xs text-slate-500 font-bold mt-0.5 hover:underline">
                support@loadafrica.app
              </a>
            </div>
          </div>

          {/* Card 3: Regions */}
          <div className="bg-white border border-slate-200/80 p-6 rounded-2xl flex items-center gap-5 shadow-xs">
            <div className="h-12 w-12 rounded-full border border-amber-500/20 text-[#f99c00] flex items-center justify-center shrink-0 bg-amber-50/10">
              <MapPin className="h-5 w-5" />
            </div>
            <div>
              <h4 className="font-extrabold text-sm text-slate-950">Operating Regions</h4>
              <p className="text-xs text-slate-500 font-bold mt-0.5">Deliveries all over South Africa</p>
            </div>
          </div>

          {/* Card 4: Business registration */}
          <div className="bg-white border border-slate-200/80 p-6 rounded-2xl flex items-center gap-5 shadow-xs">
            <div className="h-12 w-12 rounded-full border border-amber-500/20 text-[#f99c00] flex items-center justify-center shrink-0 bg-amber-50/10">
              <Building className="h-5 w-5" />
            </div>
            <div>
              <h4 className="font-extrabold text-sm text-slate-950">Loadafrica (Pty) Ltd</h4>
              <p className="text-xs text-slate-500 font-bold mt-0.5">Company Reg 2016 / 389702 / 07</p>
            </div>
          </div>
        </div>
      </main>

      <Footer />

    </div>
  );
}
