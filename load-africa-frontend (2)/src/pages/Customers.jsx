import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Truck, Box, Sofa, Mountain, Building, ShieldCheck, Clock, Mail, MessageSquare, ArrowLeft
} from 'lucide-react';
import { Card } from '../components/ui';

export default function Customers() {
  const navigate = useNavigate();

  const customerServices = [
    {
      title: 'Business Deliveries',
      desc: 'Daily courier runs, retail distribution and e-commerce drop-offs with bakkies and 1-ton trucks.',
      icon: Box
    },
    {
      title: 'Furniture Removal',
      desc: 'Home and office moves with furniture trucks and trained crews — packing, loading, delivery.',
      icon: Sofa
    },
    {
      title: 'Sand & Rubble Removal',
      desc: 'Site clearing, rubble removal and sand delivery with tippers, skips and tipper trucks.',
      icon: Mountain
    },
    {
      title: 'Construction Loads',
      desc: 'Stone, cement and building material delivered with tippers and side tippers.',
      icon: Building
    },
    {
      title: 'Bakkie & Truck Hire',
      desc: 'On-demand bakkie hire and 4-ton or 8-ton truck hire with vetted drivers.',
      icon: Truck
    },
    {
      title: 'Insured Loads',
      desc: 'Verified drivers, insured cargo and live tracking on every booking.',
      icon: ShieldCheck
    },
    {
      title: 'Same-Day Service',
      desc: 'Same-day pickups all over South Africa when you need it fast.',
      icon: Clock
    }
  ];

  return (
    <div className="min-h-screen bg-white text-slate-900 font-sans overflow-x-hidden relative selection:bg-amber-500 selection:text-slate-950">
      <Navbar />

      {/* Hero Header Area with Atmospheric Truck Shadow Background */}
      <div className="relative z-10 w-full overflow-hidden bg-[#070b14] text-white border-b border-slate-800 py-14 lg:py-24 mt-16">
        {/* Full-width High-Impact Truck Backdrop */}
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          <img 
            src="https://images.unsplash.com/photo-1601584115197-04ecc0da31d7?w=2000&auto=format&fit=crop&q=85" 
            alt="Transport Freight Truck" 
            className="w-full h-full object-cover object-[center_35%] opacity-65 filter brightness-105 contrast-115 scale-105" 
          />
          {/* Multi-directional Shadow Vignette */}
          <div className="absolute inset-0 bg-[#070b14]/50"></div>
          <div className="absolute inset-0 bg-gradient-to-r from-[#070b14]/95 via-[#070b14]/70 to-[#070b14]/50"></div>
          <div className="absolute inset-0 bg-gradient-to-t from-[#070b14] via-transparent to-[#070b14]/80"></div>
          {/* Ambient amber warmth accent */}
          <div className="absolute top-1/3 left-10 w-[30rem] h-[30rem] bg-amber-500/15 rounded-full blur-3xl pointer-events-none"></div>
        </div>

        <main className="relative z-10 max-w-7xl mx-auto px-6 text-left space-y-6">
          <button 
            onClick={() => navigate('/')}
            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-900/80 backdrop-blur-md border border-slate-700/80 text-slate-300 hover:text-white transition-colors text-xs font-bold uppercase tracking-wider mb-2 shadow-md"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Home
          </button>
          
          <div className="space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-950/80 border border-amber-500/40 text-[#EF9A30] text-xs font-bold uppercase tracking-wider backdrop-blur-md shadow-lg">
              <span className="h-2 w-2 rounded-full bg-amber-400 animate-ping"></span>
              <span>For Customers · On-Demand Logistics</span>
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black text-white leading-tight uppercase max-w-4xl tracking-tight drop-shadow-[0_4px_16px_rgba(0,0,0,0.9)]">
              MOVE ANYTHING ACROSS <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-400 via-amber-300 to-yellow-500">SOUTH AFRICA</span>
            </h1>

            <p className="text-sm sm:text-base text-slate-200 font-medium leading-relaxed max-w-3xl drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)]">
              Whether it's a single bakkie courier run or a full fleet of trucks, LoadAfrica connects you with verified drivers all over South Africa with instant quotes and live GPS telematics.
            </p>

            <div className="flex flex-wrap gap-4 pt-4">
              <button
                onClick={() => navigate('/')}
                className="px-8 py-3.5 bg-gradient-to-r from-amber-500 to-amber-400 hover:from-amber-400 hover:to-amber-300 text-slate-950 font-black rounded-xl text-xs uppercase tracking-wider transition-all shadow-xl shadow-amber-500/25 active:scale-[0.99]"
              >
                BOOK A LOAD NOW
              </button>
              <button
                onClick={() => navigate('/fleet')}
                className="px-8 py-3.5 bg-slate-900/85 hover:bg-slate-800/90 text-white font-black rounded-xl text-xs tracking-wider uppercase border border-slate-700/80 backdrop-blur-md transition-all shadow-md hover:border-slate-500"
              >
                EXPLORE FLEET
              </button>
            </div>
          </div>
        </main>
      </div>

      {/* Main Content Area */}
      <main className="max-w-7xl mx-auto px-6 py-16 text-left">
        {/* Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {customerServices.map((srv, idx) => {
            const Icon = srv.icon;
            return (
              <Card key={idx} className="bg-white border border-slate-200/80 p-6 text-left space-y-4 shadow-xs rounded-2xl hover:shadow-lg transition-all hover:border-slate-300">
                <div className="h-10 w-10 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center shrink-0 border border-amber-100">
                  <Icon className="h-5 w-5" />
                </div>
                <div className="space-y-2">
                  <h4 className="font-extrabold text-base text-slate-950">{srv.title}</h4>
                  <p className="text-xs text-slate-500 leading-relaxed font-medium">{srv.desc}</p>
                </div>
              </Card>
            );
          })}
        </div>
      </main>

      {/* Bottom CTA with Truck Shadow */}
      <section className="bg-[#070b14] py-16 border-t border-slate-800 text-center text-white relative overflow-hidden">
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          <img 
            src="https://images.unsplash.com/photo-1519003722824-194d4455a60c?w=2000&auto=format&fit=crop&q=85" 
            alt="Truck background" 
            className="w-full h-full object-cover object-center opacity-30 filter brightness-105 contrast-125" 
          />
          <div className="absolute inset-0 bg-[#070b14]/75"></div>
          <div className="absolute inset-0 bg-gradient-to-t from-[#070b14] via-transparent to-[#070b14]"></div>
        </div>
        <div className="max-w-4xl mx-auto px-6 space-y-4 relative z-10">
          <h2 className="text-2xl sm:text-3xl font-black uppercase tracking-tight text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)]">
            Ready to ship your cargo?
          </h2>
          <p className="text-slate-300 text-sm font-medium max-w-xl mx-auto">
            Get instant competitive quotes from verified transporters across South Africa.
          </p>
          <div className="pt-2">
            <button 
              onClick={() => navigate('/')} 
              className="px-8 py-3.5 bg-gradient-to-r from-amber-500 to-amber-400 hover:from-amber-400 hover:to-amber-300 text-slate-950 font-black rounded-xl text-xs uppercase tracking-wider transition-all shadow-lg shadow-amber-500/25"
            >
              Get Started
            </button>
          </div>
        </div>
      </section>

      <Footer />

    </div>
  );
}
