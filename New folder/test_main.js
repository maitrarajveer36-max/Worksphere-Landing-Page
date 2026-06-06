
        // Polyfills for Supabase variables to prevent ReferenceErrors
        const sb = window.sb || null;
        const getSupabaseUser = window.getSupabaseUser || (async () => null);
        const syncPendingProfile = window.syncPendingProfile || (async () => {});
        const logDownload = window.logDownload || (async () => {});

        document.addEventListener('DOMContentLoaded', () => {
            const SUPABASE_URL = window.SUPABASE_URL || '';
            const SUPABASE_ANON_KEY = window.SUPABASE_ANON_KEY || '';
            const supabaseEnabled = !!(window.supabase && SUPABASE_URL && SUPABASE_ANON_KEY);
            const sb = supabaseEnabled ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY) : null;

            async function getSupabaseUser() {
                if (!sb) return null;
                const { data } = await sb.auth.getSession();
                return data.session?.user || null;
            }

            async function syncPendingProfile(user) {
                if (!sb || !user) return;
                const str = localStorage.getItem('pyos_pending_profile');
                if (!str) return;
                let pending;
                try {
                    pending = JSON.parse(str);
                } catch {
                    localStorage.removeItem('pyos_pending_profile');
                    return;
                }
                const payload = {
                    id: user.id,
                    email: pending.email || user.email || null,
                    full_name: pending.name || null,
                    phone: pending.phone || null,
                    user_type: pending.type || null
                };
                const { error } = await sb.from('profiles').upsert(payload, { onConflict: 'id' });
                if (!error) localStorage.removeItem('pyos_pending_profile');
            }

            async function logDownload(user, res) {
                if (!sb || !user || !res) return;
                await sb.from('resource_downloads').insert({
                    user_id: user.id,
                    resource_id: res.id,
                    resource_title: res.title
                });
            }
            
            // --- 1. SPA Routing Logic ---
            const pages = document.querySelectorAll('.page-view');
            const navLinks = document.querySelectorAll('.nav-link');
            
            function navigateTo(hash) {
                const targetPageId = hash ? `page-${hash.substring(1)}` : 'page-home';
                let found = false;

                pages.forEach(page => {
                    if (page.id === targetPageId) {
                        page.classList.add('active');
                        found = true;
                    } else {
                        page.classList.remove('active');
                    }
                });

                // Fallback to home if hash is invalid
                if (!found) {
                    document.getElementById('page-home').classList.add('active');
                    history.pushState(null, null, '#home');
                }
                
                // Scroll to top on navigation
                window.scrollTo({ top: 0, behavior: 'smooth' });
                
                // Re-trigger scroll animations for new page
                setTimeout(initScrollReveal, 100);
            }

            // Listen for hash changes
            window.addEventListener('hashchange', () => {
                navigateTo(window.location.hash);
            });

            // Initial load
            if (window.location.hash) {
                navigateTo(window.location.hash);
            }

            // --- 2. Mobile Menu Logic ---
            const mobileMenuBtn = document.getElementById('mobile-menu-btn');
            const mobileMenu = document.getElementById('mobile-menu');
            const mobileMenuLinks = document.querySelectorAll('.mobile-link');
            let isMenuOpen = false;

            function toggleMenu() {
                isMenuOpen = !isMenuOpen;
                const icon = mobileMenuBtn.querySelector('i');
                if (isMenuOpen) {
                    mobileMenu.classList.remove('translate-x-full');
                    icon.classList.remove('fa-bars');
                    icon.classList.add('fa-times');
                    document.body.style.overflow = 'hidden'; // Prevent scrolling
                } else {
                    mobileMenu.classList.add('translate-x-full');
                    icon.classList.remove('fa-times');
                    icon.classList.add('fa-bars');
                    document.body.style.overflow = '';
                }
            }

            mobileMenuBtn.addEventListener('click', toggleMenu);
            mobileMenuLinks.forEach(link => {
                link.addEventListener('click', () => {
                    if(isMenuOpen) toggleMenu();
                });
            });

            // --- 3. Navbar Scroll Effect ---
            const navbar = document.getElementById('navbar');
            window.addEventListener('scroll', () => {
                if (window.scrollY > 20) {
                    navbar.classList.add('bg-brand-bg/80', 'backdrop-blur-lg', 'border-white/10');
                    navbar.classList.remove('border-transparent', 'py-4');
                    navbar.classList.add('py-2');
                } else {
                    navbar.classList.remove('bg-brand-bg/80', 'backdrop-blur-lg', 'border-white/10');
                    navbar.classList.add('border-transparent', 'py-4');
                    navbar.classList.remove('py-2');
                }
            });

            // --- 4. Scroll Reveal Animation ---
            function initScrollReveal() {
                const revealElements = document.querySelectorAll('.page-view.active .reveal');
                const revealOptions = {
                    threshold: 0.1,
                    rootMargin: "0px 0px -50px 0px"
                };

                const observer = new IntersectionObserver((entries, obs) => {
                    entries.forEach(entry => {
                        if (entry.isIntersecting) {
                            entry.target.classList.add('active');
                            obs.unobserve(entry.target);
                        }
                    });
                }, revealOptions);

                revealElements.forEach(el => {
                    el.classList.remove('active'); // Reset for SPA navigation
                    observer.observe(el);
                });
            }
            initScrollReveal();

            // --- 6. Resources Hub & Analytics Logic ---
            
            // Analytics DB (Local Storage)
            if (!localStorage.getItem('pyos_analytics')) {
                localStorage.setItem('pyos_analytics', JSON.stringify({
                    totalDownloads: 0,
                    registeredUsers: 0,
                    userTypes: {},
                    resourcePopularity: {},
                    waitlistSignups: 0
                }));
            }

            const resourcesData = [
                {
                    id: 'res-roadmap',
                    title: 'Robotics Engineer Roadmap',
                    desc: 'A complete step-by-step visual guide to mastering the skills required to become a robotics engineer in 2026. From Python basics to ROS2 and kinematics.',
                    img: 'robotics enginner.png',
                    time: '15 min read',
                    category: 'Roadmap',
                    author: 'Worksphere Education Team',
                    topics: ['Mathematics Fundamentals', 'Kinematics & Dynamics', 'ROS2 Architecture', 'Computer Vision Pipelines'],
                    fileUrl: 'https://docs.google.com/document/d/1qA4ogR0_cZRp5tzzUmTqAiGrbxfTu7AO2z49NvIiZ04/edit?usp=drive_link'
                },
                {
                    id: 'res-components',
                    title: 'Essential Robotics Components Guide',
                    desc: 'A comprehensive handbook breaking down actuators, sensors, microcontrollers, and computing boards. Learn how to spec hardware for your next build.',
                    img: 'componenets.png',
                    time: '20 min read',
                    category: 'Guide',
                    author: 'Worksphere Hardware Team',
                    topics: ['LIDAR vs Depth Cameras', 'Brushless vs Stepper Motors', 'Choosing a compute unit (Pi vs Jetson)'],
                    fileUrl: 'https://docs.google.com/document/d/1CcsA7GetjvTp80-GLvmy3uZ1NO7JYiUkoE2TIGnvKns/edit?usp=drive_link'
                },
                {
                    id: 'res-projects',
                    title: '50 Robotics Projects You Can Actually Build',
                    desc: 'A curated list of 50 open-source robotics projects ranging from beginner (Arduino bots) to advanced (autonomous drones and robotic arms) with source links.',
                    img: '50.png',
                    time: '30 min read',
                    category: 'Projects',
                    author: 'PyOs Community',
                    topics: ['Autonomous Navigation', 'Object Sorting Arms', 'Self-Balancing Robots', 'Drone Flight Controllers'],
                    fileUrl: 'https://docs.google.com/document/d/1LTcuLvMDRDUQ0H_gfF7_pVEzM0ArmG_cLlAHbMoKxUc/edit?usp=sharing'
                }
            ];

            // Render Grid
            const grid = document.getElementById('resources-grid');
            if(grid) {
                grid.innerHTML = resourcesData.map(res => `
                    <div class="glass-card rounded-2xl overflow-hidden group flex flex-col h-full border-white/10 hover:border-brand-primary/50 transition-all duration-300">
                        <div class="relative h-48 overflow-hidden cursor-pointer" onclick="openResourceDetails('${res.id}')">
                            <img src="${res.img}" alt="${res.title}" class="w-full h-full object-cover transform group-hover:scale-105 transition-transform duration-500">
                            <div class="absolute top-4 left-4 px-3 py-1 bg-black/60 backdrop-blur-md rounded-full border border-white/10 text-[10px] uppercase tracking-wider font-bold text-white">
                                ${res.category}
                            </div>
                            <div class="absolute bottom-4 right-4 px-2 py-1 bg-black/60 backdrop-blur-md rounded border border-white/10 text-xs text-gray-300 font-mono flex items-center gap-1">
                                <i class="fa-regular fa-clock"></i> ${res.time}
                            </div>
                        </div>
                        <div class="p-6 flex flex-col flex-1">
                            <h3 class="text-xl font-bold text-white mb-2 cursor-pointer hover:text-brand-primary transition-colors" onclick="openResourceDetails('${res.id}')">${res.title}</h3>
                            <p class="text-sm text-gray-400 mb-6 flex-1">${res.desc}</p>
                            <button onclick="handleDownloadClick('${res.id}')" class="w-full py-3 rounded-xl bg-white/5 border border-white/10 text-white font-semibold hover:bg-brand-primary hover:border-brand-primary transition-all flex items-center justify-center gap-2">
                                Download Resource <i class="fa-solid fa-download text-sm"></i>
                            </button>
                        </div>
                    </div>
                `).join('');
            }

            // Expose logic to global window for inline onclicks
            window.openResourceDetails = function(id) {
                const res = resourcesData.find(r => r.id === id);
                if(!res) return;
                
                const content = document.getElementById('resource-detail-content');
                content.innerHTML = `
                    <div class="flex flex-col md:flex-row gap-8 items-start">
                        <div class="w-full md:w-1/2 rounded-2xl overflow-hidden border border-white/10 shadow-2xl">
                            <img src="${res.img}" alt="${res.title}" class="w-full h-auto">
                        </div>
                        <div class="w-full md:w-1/2">
                            <div class="inline-flex items-center gap-2 px-3 py-1 bg-brand-primary/10 rounded-full border border-brand-primary/20 text-brand-primary text-xs font-bold uppercase tracking-widest mb-4">${res.category}</div>
                            <h1 class="text-3xl md:text-4xl font-display font-bold text-white mb-4">${res.title}</h1>
                            <div class="flex items-center gap-4 text-sm text-gray-400 mb-6 font-mono">
                                <span><i class="fa-solid fa-pen-nib mr-1"></i> ${res.author}</span>
                                <span><i class="fa-regular fa-clock mr-1"></i> ${res.time}</span>
                            </div>
                            <p class="text-gray-300 leading-relaxed mb-8">${res.desc}</p>
                            
                            <h4 class="text-white font-bold mb-3">Key Topics Covered:</h4>
                            <ul class="space-y-2 mb-8">
                                ${res.topics.map(t => `<li class="flex items-center gap-2 text-sm text-gray-400"><i class="fa-solid fa-check text-brand-success text-xs"></i> ${t}</li>`).join('')}
                            </ul>
                            
                            <button onclick="handleDownloadClick('${res.id}')" class="px-8 py-4 rounded-xl btn-primary text-white font-bold text-lg flex items-center justify-center gap-2 w-full md:w-auto shadow-lg shadow-black/20">
                                Download Now <i class="fa-solid fa-cloud-arrow-down"></i>
                            </button>
                        </div>
                    </div>
                `;
                
                window.location.hash = '#resource-details';
            };

            window.handleDownloadClick = async function(id) {
                if (sb) {
                    const user = await getSupabaseUser();
                    if (user) {
                        await triggerDownload(id, user);
                        return;
                    }
                }

                const userStr = localStorage.getItem('pyos_user');
                if (userStr && !sb) {
                    await triggerDownload(id);
                    return;
                }

                document.getElementById('pending-download-id').value = id;
                const modal = document.getElementById('download-modal');
                const content = document.getElementById('download-modal-content');
                modal.classList.remove('hidden');
                modal.classList.add('flex');
                setTimeout(() => {
                    content.classList.remove('scale-95', 'opacity-0');
                    content.classList.add('scale-100', 'opacity-100');
                }, 10);
            };

            window.closeDownloadModal = function() {
                const modal = document.getElementById('download-modal');
                const content = document.getElementById('download-modal-content');
                content.classList.remove('scale-100', 'opacity-100');
                content.classList.add('scale-95', 'opacity-0');
                setTimeout(() => {
                    modal.classList.add('hidden');
                    modal.classList.remove('flex');
                }, 300);
            };

            window.handleResourceSignup = async function(e) {
                e.preventDefault();
                const name = document.getElementById('res-name').value;
                const email = document.getElementById('res-email').value;
                const phone = document.getElementById('res-phone').value;
                const type = document.getElementById('res-type').value;
                const pendingId = document.getElementById('pending-download-id').value;
                
                const btn = e.target.querySelector('button[type="submit"]');
                const origHtml = btn.innerHTML;
                btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Unlocking...';

                if (!sb) {
                    setTimeout(() => {
                        localStorage.setItem('pyos_user', JSON.stringify({ name, email, phone, type }));
                        
                        let analytics = JSON.parse(localStorage.getItem('pyos_analytics'));
                        analytics.registeredUsers += 1;
                        analytics.userTypes[type] = (analytics.userTypes[type] || 0) + 1;
                        localStorage.setItem('pyos_analytics', JSON.stringify(analytics));

                        btn.innerHTML = origHtml;
                        closeDownloadModal();
                        updateDashboard();
                        
                        if(pendingId) {
                            triggerDownload(pendingId);
                        }
                    }, 800);
                    return;
                }

                const redirectTo = `${window.location.href.split('#')[0]}#resources`;
                localStorage.setItem('pyos_pending_profile', JSON.stringify({ name, email, phone, type }));

                const user = await getSupabaseUser();
                if (user) {
                    await syncPendingProfile(user);
                    btn.innerHTML = origHtml;
                    closeDownloadModal();
                    await updateDashboard();
                    if (pendingId) await triggerDownload(pendingId, user);
                    return;
                }

                const { error } = await sb.auth.signInWithOtp({
                    email,
                    options: { emailRedirectTo: redirectTo }
                });

                btn.innerHTML = origHtml;
                closeDownloadModal();

                if (error) {
                    showToast(error.message, 'error');
                    return;
                }

                if (pendingId) localStorage.setItem('pyos_pending_download_id', pendingId);
                showToast('Check your email to continue. After you return, the download will start.');
            };

            window.triggerDownload = async function(id, passedUser) {
                const res = resourcesData.find(r => r.id === id);
                if(!res) return;
                
                showToast(`Starting download: ${res.title}`);
                
                // Track Download History for User
                let downloads = JSON.parse(localStorage.getItem('pyos_downloads') || '[]');
                if(!downloads.includes(id)) {
                    downloads.push(id);
                    localStorage.setItem('pyos_downloads', JSON.stringify(downloads));
                }
                
                const user = passedUser || (sb ? await getSupabaseUser() : null);
                if (sb && user) {
                    await logDownload(user, res);
                } else {
                    let analytics = JSON.parse(localStorage.getItem('pyos_analytics'));
                    analytics.totalDownloads += 1;
                    analytics.resourcePopularity[id] = (analytics.resourcePopularity[id] || 0) + 1;
                    localStorage.setItem('pyos_analytics', JSON.stringify(analytics));
                }

                updateDashboard();

                if (sb && user && res.storageBucket && res.storagePath) {
                    const { data, error } = await sb.storage.from(res.storageBucket).createSignedUrl(res.storagePath, 120);
                    if (!error && data?.signedUrl) {
                        window.open(data.signedUrl, '_blank');
                        return;
                    }
                }

                if (res.fileUrl && res.fileUrl !== '#') {
                    window.open(res.fileUrl, '_blank');
                    return;
                }

                const element = document.createElement('a');
                const fileBlob = new Blob(['Simulated Resource Content for ' + res.title + '\n\nWelcome to PyOs!'], {type: 'text/plain'});
                element.setAttribute('href', URL.createObjectURL(fileBlob));
                element.setAttribute('download', `${res.title.replace(/\\s+/g, '_')}.txt`);
                element.style.display = 'none';
                document.body.appendChild(element);
                element.click();
                document.body.removeChild(element);
            };

            window.updateDashboard = async function() {
                const dash = document.getElementById('auth-dashboard');
                if (!dash) return;

                if (sb) {
                    const user = await getSupabaseUser();
                    if (!user) {
                        dash.classList.add('hidden');
                        return;
                    }

                    dash.classList.remove('hidden');
                    let firstName = 'Innovator';

                    const { data: profile } = await sb
                        .from('profiles')
                        .select('full_name')
                        .eq('id', user.id)
                        .maybeSingle();

                    if (profile?.full_name) firstName = profile.full_name.split(' ')[0];
                    else if (user.email) firstName = user.email.split('@')[0];

                    const { count: downloadCount } = await sb
                        .from('resource_downloads')
                        .select('id', { count: 'exact', head: true })
                        .eq('user_id', user.id);

                    const downloads = Number.isFinite(downloadCount) ? downloadCount : 0;
                    document.getElementById('dash-user-name').textContent = firstName;
                    document.getElementById('dash-stat-downloads').textContent = downloads;
                    document.getElementById('dash-stat-available').textContent = Math.max(0, resourcesData.length - downloads);
                    return;
                }

                const userStr = localStorage.getItem('pyos_user');
                
                if (userStr && dash) {
                    const user = JSON.parse(userStr);
                    const downloads = JSON.parse(localStorage.getItem('pyos_downloads') || '[]');
                    
                    dash.classList.remove('hidden');
                    document.getElementById('dash-user-name').textContent = user.name.split(' ')[0];
                    document.getElementById('dash-stat-downloads').textContent = downloads.length;
                    document.getElementById('dash-stat-available').textContent = resourcesData.length - downloads.length;
                }
            };

            // Init dashboard state on load
            updateDashboard();

            window.handleSignOut = async function() {
                if (!sb) return;
                await sb.auth.signOut();
                await updateDashboard();
                showToast('Signed out');
            };

            if (sb) {
                sb.auth.onAuthStateChange(async (_event, session) => {
                    const user = session?.user || null;
                    if (user) {
                        await syncPendingProfile(user);
                        const pendingId = localStorage.getItem('pyos_pending_download_id');
                        if (pendingId) {
                            localStorage.removeItem('pyos_pending_download_id');
                            await triggerDownload(pendingId, user);
                        }
                    }
                    await updateDashboard();
                });
            }

        });

        // --- 5. Form Handling & Custom Toast ---
        function showToast(message, type = 'success') {
            const container = document.getElementById('toast-container');
            const toast = document.createElement('div');
            toast.className = `toast`;
            
            let icon = type === 'success' ? '<i class="fa-solid fa-circle-check text-brand-success text-xl"></i>' : '<i class="fa-solid fa-circle-xmark text-red-500 text-xl"></i>';
            let borderColor = type === 'success' ? '#00FFB2' : '#EF4444';
            
            toast.style.borderColor = borderColor;
            toast.innerHTML = `${icon} <span class="font-medium text-sm">${message}</span>`;
            
            container.appendChild(toast);
            
            // Trigger animation
            requestAnimationFrame(() => {
                toast.classList.add('show');
            });

            // Remove after 3 seconds
            setTimeout(() => {
                toast.classList.remove('show');
                setTimeout(() => toast.remove(), 300); // Wait for transition
            }, 3500);
        }

        async function handleWaitlist(event, formId) {
            event.preventDefault();
            const form = document.getElementById(formId);
            const btn = form.querySelector('button[type="submit"]');
            const originalText = btn.innerHTML;
            const name = form.querySelector('input[type="text"]')?.value || '';
            const email = form.querySelector('input[type="email"]')?.value || '';
            const userType = form.querySelector('select')?.value || '';
            
            // Loading state
            btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Processing...';
            btn.disabled = true;
            btn.classList.add('opacity-70');

            // Track analytics
            let analytics = JSON.parse(localStorage.getItem('pyos_analytics') || '{}');
            analytics.waitlistSignups = (analytics.waitlistSignups || 0) + 1;
            localStorage.setItem('pyos_analytics', JSON.stringify(analytics));

            setTimeout(() => {
                btn.innerHTML = originalText;
                btn.disabled = false;
                btn.classList.remove('opacity-70');
                form.reset();
                showToast("Welcome to the founding testers list! Keep an eye on your email.");
                
                // If on waitlist page, maybe navigate back home after success
                if(window.location.hash === '#waitlist') {
                   setTimeout(() => { window.location.hash = '#home'; }, 2000);
                }
            }, 1500);

            if (window.supabase && window.SUPABASE_URL && window.SUPABASE_ANON_KEY) {
                const sb = window.supabase.createClient(window.SUPABASE_URL, window.SUPABASE_ANON_KEY);
                await sb.from('waitlist_signups').insert({
                    full_name: name,
                    email,
                    user_type: userType,
                    source: formId
                });
            }
        }
    