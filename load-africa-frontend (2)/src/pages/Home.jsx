import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Truck, ArrowRight, Star, ChevronDown, CheckCircle2, ShieldCheck,
  MapPin, Scale, MessageSquare, Phone, Mail, Building, Plus, UserCheck, Users,
  Play, Zap, Shield, FileText, Bike, Car, HardHat, Hammer, Trash, Sofa, Milestone, Droplet, Compass, X
} from 'lucide-react';
import { Button, Input, Select, Card, GooglePlacesInput } from '../components/ui';
import Footer from '../components/Footer';
import Navbar from '../components/Navbar';
import { authService } from '../services/authService';
import CreateBooking from './customer/CreateBooking';

export default function Home() {
  const navigate = useNavigate();
  const [user, setUser] = useState(authService.getCurrentUser());

  useEffect(() => {
    const handleUserUpdate = () => setUser(authService.getCurrentUser());
    window.addEventListener('user-updated', handleUserUpdate);
    return () => window.removeEventListener('user-updated', handleUserUpdate);
  }, []);

  const handleDashboardClick = () => {
    if (!user) return navigate('/login');
    switch (user.role) {
      case 'CUSTOMER': navigate('/customer/dashboard'); break;
      case 'DRIVER': navigate('/driver/dashboard'); break;
      case 'FLEET_OWNER': navigate('/fleet-portal/dashboard'); break;
      case 'BROKER': navigate('/broker/dashboard'); break;
      case 'ADMIN': 
      case 'SUPER_ADMIN': 
        navigate('/admin-portal/dashboard'); break;
      default: navigate('/login');
    }
  };

  // FAQ accordion states
  const [faqOpen, setFaqOpen] = useState({});

  const toggleFaq = (index) => {
    setFaqOpen(prev => ({ ...prev, [index]: !prev[index] }));
  };

  const MotorbikeIcon = (props) => (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <circle cx="5" cy="16" r="3" />
      <circle cx="19" cy="16" r="3" />
      <path d="M5 16h3.5l2.5-4h4l1.5 4H19" />
      <path d="M11 12 9 7.5h4" />
      <path d="m14 8 2.5 4" />
      <path d="M14 6h3" />
    </svg>
  );

  const servicesList = [
    {
      title: 'Courier & Same-Day',
      desc: 'Bakkies for parcels, e-commerce and small business deliveries.',
      icon: MotorbikeIcon
    },
    {
      title: 'Furniture Removals',
      desc: 'Home and office moves with furniture trucks and trained crews.',
      icon: Sofa
    },
    {
      title: 'Sand & Rubble Removal',
      desc: 'Site clearing, rubble removal and sand delivery with tippers and skips.',
      icon: Trash
    },
    {
      title: 'Construction Loads',
      desc: 'Stone, cement and building material with tippers and flatbeds.',
      icon: Hammer
    },
    {
      title: '4-Ton & 8-Ton Trucks',
      desc: 'Pallet loads, retail distribution and heavier business cargo.',
      icon: Truck
    },
    {
      title: 'Side Tippers',
      desc: 'Bulk mining and aggregate haulage across SA.',
      icon: Milestone
    }
  ];

  return (
    <div className="min-h-screen bg-white text-slate-900 font-sans overflow-x-hidden relative selection:bg-amber-500 selection:text-slate-950">

      <Navbar />

      {/* ── FULL-PAGE HERO LANDING SECTION (TRUCK BACKGROUND WITH CINEMATIC SHADOW) ── */}
      <div className="relative z-10 text-white w-full overflow-hidden border-b border-slate-800 bg-[#070b14] min-h-[calc(100vh-4rem)] flex items-center py-10 lg:py-14 mt-16">
        {/* Full-width High-Impact Truck Backdrop with Clear Visibility */}
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          <img 
            src="https://images.unsplash.com/photo-1601584115197-04ecc0da31d7?w=2000&auto=format&fit=crop&q=85" 
            alt="Commercial Logistics Freight Truck" 
            className="w-full h-full object-cover object-[25%_center] lg:object-[28%_center] opacity-80 filter brightness-105 contrast-115 scale-105" 
          />
          {/* Cinematic Shadow & Vignette: clearly reveals the truck while guaranteeing crisp text contrast */}
          <div className="absolute inset-0 bg-[#070b14]/50"></div>
          <div className="absolute inset-0 bg-gradient-to-r from-[#070b14]/85 via-[#070b14]/45 to-[#070b14]/70"></div>
          <div className="absolute inset-0 bg-gradient-to-t from-[#070b14] via-transparent to-[#070b14]/75"></div>
          {/* Ambient amber warmth accent */}
          <div className="absolute top-1/3 left-10 w-[28rem] h-[28rem] bg-amber-500/15 rounded-full blur-3xl pointer-events-none"></div>
        </div>

        <section className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            
            {/* LEFT COLUMN: Hero Content (5 cols on Desktop) */}
            <div className="lg:col-span-5 w-full text-left space-y-4">
              
              {/* Top Text & Heading */}
              <div className="space-y-3.5">
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-slate-950/80 border border-amber-500/40 text-[#EF9A30] text-xs font-bold uppercase tracking-wider backdrop-blur-md shadow-lg">
                  <span className="h-2 w-2 rounded-full bg-amber-400 animate-ping"></span>
                  <span>Deliveries all over South Africa</span>
                </div>
                
                <h1 className="text-3xl sm:text-4xl lg:text-4xl xl:text-5xl font-black text-white leading-tight tracking-tight drop-shadow-[0_3px_14px_rgba(0,0,0,0.9)]">
                  Book Bakkies, Trucks & Freight <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-400 via-amber-300 to-yellow-500">Across SA</span>
                </h1>

                <p className="text-sm sm:text-[15px] text-slate-200 font-medium leading-relaxed max-w-lg drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)]">
                  Bakkie hire, truck hire, load board, furniture removal and enterprise haulage across South Africa — instant automated quotes, verified transporters, and insured loads.
                </p>

                {/* Trust badges row */}
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800/80 border border-slate-700/70 text-xs font-semibold text-slate-200 shadow-xs">
                    <ShieldCheck className="h-3.5 w-3.5 text-emerald-400 shrink-0" /> Goods Insured
                  </span>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800/80 border border-slate-700/70 text-xs font-semibold text-slate-200 shadow-xs">
                    <Zap className="h-3.5 w-3.5 text-amber-400 shrink-0" /> Instant Quotes
                  </span>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800/80 border border-slate-700/70 text-xs font-semibold text-slate-200 shadow-xs">
                    <MapPin className="h-3.5 w-3.5 text-blue-400 shrink-0" /> Live GPS
                  </span>
                </div>

                {/* Action CTAs */}
                <div className="flex items-center gap-3 pt-2">
                  {user ? (
                    <>
                      <button
                        onClick={(e) => {
                          e.preventDefault();
                          handleDashboardClick();
                        }}
                        className="flex-1 px-5 py-3 bg-gradient-to-r from-amber-500 to-amber-400 hover:from-amber-400 hover:to-amber-300 text-slate-950 font-black rounded-xl text-center text-xs sm:text-sm tracking-wider transition-all uppercase shadow-md shadow-amber-500/20 active:scale-[0.99]"
                      >
                        Go to Dashboard
                      </button>
                      <button
                        onClick={(e) => {
                          e.preventDefault();
                          document.getElementById('services')?.scrollIntoView({ behavior: 'smooth' });
                        }}
                        className="px-5 py-3 bg-slate-800/80 hover:bg-slate-700 border border-slate-700 text-white font-bold rounded-xl text-center text-xs sm:text-sm tracking-wider transition-all uppercase shadow-xs"
                      >
                        Explore Fleet
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        onClick={(e) => {
                          e.preventDefault();
                          const pickupInput = document.getElementById('pickup');
                          if (pickupInput) {
                            pickupInput.focus();
                            pickupInput.scrollIntoView({ behavior: 'smooth', block: 'center' });
                          }
                        }}
                        className="flex-1 px-5 py-3 bg-gradient-to-r from-amber-500 to-amber-400 hover:from-amber-400 hover:to-amber-300 text-slate-950 font-black rounded-xl text-center text-xs sm:text-sm tracking-wider transition-all uppercase shadow-md shadow-amber-500/20 active:scale-[0.99] flex items-center justify-center gap-2"
                      >
                        <span>Book Transport</span>
                        <ArrowRight className="h-4 w-4" />
                      </button>
                      <button
                        onClick={(e) => {
                          e.preventDefault();
                          navigate('/register');
                        }}
                        className="flex-1 px-5 py-3 bg-slate-800/80 hover:bg-slate-700/90 border border-slate-700 text-white font-bold rounded-xl text-center text-xs sm:text-sm tracking-wider transition-all uppercase shadow-xs hover:border-slate-500"
                      >
                        Join as Transporter
                      </button>
                    </>
                  )}
                </div>

                {/* Live Stats Row */}
                <div className="pt-3 border-t border-slate-800/80 flex items-center gap-5 text-xs text-slate-400">
                  <div>
                    <span className="text-white font-black text-sm block">120+</span>
                    <span className="text-[11px]">Active Transporters</span>
                  </div>
                  <div className="w-px h-6 bg-slate-800"></div>
                  <div>
                    <span className="text-white font-black text-sm block">2,400+</span>
                    <span className="text-[11px]">Delivered Loads</span>
                  </div>
                  <div className="w-px h-6 bg-slate-800"></div>
                  <div>
                    <span className="text-amber-400 font-black text-sm block">★ 4.9 / 5</span>
                    <span className="text-[11px]">Driver Rating</span>
                  </div>
                </div>

              </div>

            </div>

            {/* RIGHT COLUMN: Book Transport Widget (7 cols on Desktop) */}
            <div id="book-transport" className="lg:col-span-7 w-full">
              <CreateBooking embedded={true} />
            </div>

          </div>
        </section>
      </div>

      {/* Services Showcase */}
      <section id="services" className="py-24 bg-slate-50 border-y border-slate-200">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center mb-16 max-w-2xl mx-auto">
            <span className="text-[#EF9A30] font-bold text-sm uppercase tracking-wider block mb-2">Capabilities</span>
            <h2 className="text-3xl font-black text-slate-900 uppercase tracking-tight">Our Transport Solutions</h2>
            <p className="text-slate-500 mt-4 font-medium text-sm">
              From small parcel courier bikes to 34-ton side tippers, our transporter network is equipped for deliveries all over South Africa.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {servicesList.map((service, i) => {
              const Icon = service.icon;
              return (
                <div key={i} className="bg-white border border-slate-200 rounded-2xl p-8 hover:shadow-xl hover:border-slate-300 transition-all group flex flex-col text-left">
                  <div className="h-14 w-14 rounded-xl bg-slate-100 flex items-center justify-center mb-6 group-hover:bg-[#EF9A30] transition-colors">
                    <Icon className="h-7 w-7 text-slate-600 group-hover:text-white transition-colors" />
                  </div>
                  <h3 className="text-lg font-black text-slate-900 uppercase tracking-tight">{service.title}</h3>
                  <p className="text-sm text-slate-500 font-medium mt-3 leading-relaxed flex-1">{service.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Features grid */}
      <section className="py-24 bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center mb-16 max-w-2xl mx-auto">
            <span className="text-[#EF9A30] font-bold text-sm uppercase tracking-wider block mb-2">The LoadAfrica Difference</span>
            <h2 className="text-3xl font-black text-slate-900 uppercase tracking-tight">Why Book With Us?</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-16">
            <div className="flex gap-5 text-left items-start">
              <div className="h-12 w-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0 border border-emerald-100">
                <ShieldCheck className="h-6 w-6" />
              </div>
              <div>
                <h3 className="font-black text-slate-900 uppercase mb-2">Verified Transporters Only</h3>
                <p className="text-sm text-slate-500 font-medium leading-relaxed">
                  Every fleet owner and driver is strictly vetted by our compliance team. We verify IDs, vehicle registrations, and roadworthiness before they can accept loads.
                </p>
              </div>
            </div>
            <div className="flex gap-5 text-left items-start">
              <div className="h-12 w-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0 border border-blue-100">
                <MapPin className="h-6 w-6" />
              </div>
              <div>
                <h3 className="font-black text-slate-900 uppercase mb-2">Live GPS Tracking</h3>
                <p className="text-sm text-slate-500 font-medium leading-relaxed">
                  Once your driver is en route, track their progress in real-time through the LoadAfrica portal. You'll never have to guess where your cargo is.
                </p>
              </div>
            </div>
            <div className="flex gap-5 text-left items-start">
              <div className="h-12 w-12 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0 border border-amber-100">
                <Zap className="h-6 w-6" />
              </div>
              <div>
                <h3 className="font-black text-slate-900 uppercase mb-2">Instant Quoting</h3>
                <p className="text-sm text-slate-500 font-medium leading-relaxed">
                  No waiting around for emails. Our automated system calculates baseline estimates instantly, which our brokers finalize rapidly.
                </p>
              </div>
            </div>
            <div className="flex gap-5 text-left items-start">
              <div className="h-12 w-12 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center shrink-0 border border-purple-100">
                <CheckCircle2 className="h-6 w-6" />
              </div>
              <div>
                <h3 className="font-black text-slate-900 uppercase mb-2">Broker Managed</h3>
                <p className="text-sm text-slate-500 font-medium leading-relaxed">
                  Every load is overseen by a dedicated LoadAfrica broker who ensures the assignment goes smoothly from pickup to delivery.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-24 lg:py-28 bg-[#070b14] text-white border-y border-slate-800 relative overflow-hidden">
        {/* Atmospheric Truck Background with Multi-directional Shadow Vignette */}
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          <img 
            src="https://images.unsplash.com/photo-1519003722824-194d4455a60c?w=2000&auto=format&fit=crop&q=85" 
            alt="Commercial Logistics Freight Truck" 
            className="w-full h-full object-cover object-[center_45%] opacity-45 filter brightness-105 contrast-125 scale-105" 
          />
          {/* Shadow vignette overlays */}
          <div className="absolute inset-0 bg-[#070b14]/70"></div>
          <div className="absolute inset-0 bg-gradient-to-t from-[#070b14] via-[#070b14]/50 to-[#070b14]"></div>
          <div className="absolute inset-0 bg-gradient-to-r from-[#070b14]/90 via-transparent to-[#070b14]/90"></div>
          {/* Ambient amber warmth accent */}
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[36rem] h-[36rem] bg-amber-500/15 rounded-full blur-3xl pointer-events-none"></div>
        </div>

        <div className="max-w-4xl mx-auto px-6 text-center relative z-10">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-slate-950/80 border border-amber-500/40 text-[#EF9A30] text-xs font-bold uppercase tracking-wider backdrop-blur-md shadow-lg mb-4">
            <span className="h-2 w-2 rounded-full bg-amber-400 animate-ping"></span>
            <span>Instant Dispatch · Deliveries all over South Africa</span>
          </div>

          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black uppercase tracking-tight mb-4 text-white drop-shadow-[0_4px_16px_rgba(0,0,0,0.9)]">
            Ready to transport your load?
          </h2>

          <p className="text-slate-300 font-medium text-base sm:text-lg mb-8 max-w-2xl mx-auto leading-relaxed drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)]">
            Join thousands of businesses and individuals trusting LoadAfrica for secure, transparent, and fully insured freight logistics across South Africa.
          </p>

          {/* Feature trust pills */}
          <div className="flex flex-wrap items-center justify-center gap-2.5 sm:gap-3 mb-10">
            <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-slate-900/85 backdrop-blur-md border border-slate-700/80 text-xs font-semibold text-slate-200 shadow-md">
              <ShieldCheck className="h-4 w-4 text-emerald-400 shrink-0" /> Goods-In-Transit Insured
            </span>
            <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-slate-900/85 backdrop-blur-md border border-slate-700/80 text-xs font-semibold text-slate-200 shadow-md">
              <Zap className="h-4 w-4 text-amber-400 shrink-0" /> Instant Quotes & Matching
            </span>
            <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-slate-900/85 backdrop-blur-md border border-slate-700/80 text-xs font-semibold text-slate-200 shadow-md">
              <MapPin className="h-4 w-4 text-blue-400 shrink-0" /> Live GPS Telematics
            </span>
          </div>

          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
            {user ? (
              <button
                onClick={handleDashboardClick}
                className="w-full sm:w-auto px-8 py-4 bg-gradient-to-r from-amber-500 to-amber-400 hover:from-amber-400 hover:to-amber-300 text-slate-950 font-black rounded-xl uppercase tracking-wider transition-all shadow-xl shadow-amber-500/25 flex items-center justify-center gap-3 active:scale-[0.99]"
              >
                <span>Go to Dashboard</span>
                <ArrowRight className="h-5 w-5" />
              </button>
            ) : (
              <>
                <button
                  onClick={() => {
                    const bookSection = document.getElementById('book-transport');
                    if (bookSection) {
                      bookSection.scrollIntoView({ behavior: 'smooth', block: 'center' });
                      const pickupInput = document.getElementById('pickup');
                      if (pickupInput) pickupInput.focus();
                    } else {
                      navigate('/customer/register');
                    }
                  }}
                  className="w-full sm:w-auto px-8 py-4 bg-gradient-to-r from-amber-500 to-amber-400 hover:from-amber-400 hover:to-amber-300 text-slate-950 font-black rounded-xl uppercase tracking-wider transition-all shadow-xl shadow-amber-500/25 flex items-center justify-center gap-3 active:scale-[0.99]"
                >
                  <span>Book a Load Now</span>
                  <ArrowRight className="h-5 w-5" />
                </button>
                <button
                  onClick={() => navigate('/register')}
                  className="w-full sm:w-auto px-8 py-4 bg-slate-900/85 hover:bg-slate-800/90 text-white font-black rounded-xl uppercase tracking-wider transition-all border border-slate-700/80 backdrop-blur-md flex items-center justify-center gap-3 shadow-lg hover:border-slate-500"
                >
                  <span>Partner with Us</span>
                </button>
              </>
            )}
          </div>
        </div>
      </section>

      {/* FAQs */}
      <section className="py-24 bg-slate-50 text-left">
        <div className="max-w-3xl mx-auto px-6">
          <div className="text-center mb-16">
            <span className="text-[#EF9A30] font-bold text-sm uppercase tracking-wider block mb-2">Support</span>
            <h2 className="text-3xl font-black text-slate-900 uppercase tracking-tight">Frequently Asked Questions</h2>
          </div>
          <div className="space-y-4">
            {[
              {
                q: "How does the pricing work?",
                a: "Pricing is calculated based on total distance, vehicle class, cargo weight, and current market supply. You will receive an official quotation from our brokers before any payment is required."
              },
              {
                q: "Do you offer goods-in-transit insurance?",
                a: "Yes. All verified transporters on our network are required to carry baseline Goods-in-Transit (GIT) insurance. Additional specialized insurance can be arranged for high-value loads via our broker team."
              },
              {
                q: "How do I track my delivery?",
                a: "Once your driver is en route, you can track them via the live map on your customer dashboard. The GPS feed updates in real-time until the load is signed off."
              },
              {
                q: "Can I register as a driver?",
                a: "Drivers must be registered under a verified Fleet Owner company. We do not accept independent drivers without a registered transport business entity."
              }
            ].map((faq, i) => (
              <div key={i} className="bg-white border border-slate-200 rounded-2xl overflow-hidden transition-all shadow-sm">
                <button 
                  onClick={() => toggleFaq(i)}
                  className="w-full px-6 py-5 text-left flex justify-between items-center focus:outline-none"
                >
                  <span className="font-bold text-slate-900">{faq.q}</span>
                  <ChevronDown className={`h-5 w-5 text-slate-400 transition-transform duration-300 ${faqOpen[i] ? 'rotate-180' : ''}`} />
                </button>
                <div className={`px-6 overflow-hidden transition-all duration-300 ${faqOpen[i] ? 'max-h-48 pb-5 opacity-100' : 'max-h-0 opacity-0'}`}>
                  <p className="text-slate-500 text-sm font-medium leading-relaxed">{faq.a}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
