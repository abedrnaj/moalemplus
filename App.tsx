
import React, { useState, useEffect } from 'react';
import { HashRouter as Router, Routes, Route, Navigate, Link } from 'react-router-dom';
import { ThemeProvider, useTheme } from './components/ThemeContext';
import { AuthProvider, useAuth } from './components/AuthContext';
import Layout from './components/Layout';
import LessonPlannerForm from './components/LessonPlannerForm';
import LessonPlanDisplay from './components/LessonPlanDisplay';
import { THEME_COLORS } from './constants';
import { db, handleFirestoreError, OperationType } from './firebase';
import { collection, addDoc, query, orderBy, limit, onSnapshot } from 'firebase/firestore';

const HeroSlider: React.FC = () => {
  const images = [
    'https://images.unsplash.com/photo-1544717297-fa154ddad54f?auto=format&fit=crop&q=80&w=1200',
    'https://images.unsplash.com/photo-1497633762265-9d179a990aa6?auto=format&fit=crop&q=80&w=1200',
    'https://images.unsplash.com/photo-1524178232363-1fb2b075b655?auto=format&fit=crop&q=80&w=1200'
  ];
  const [current, setCurrent] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrent(prev => (prev + 1) % images.length);
    }, 5000);
    return () => clearInterval(timer);
  }, [images.length]);

  return (
    <div className="absolute inset-0 z-0 overflow-hidden bg-slate-900">
      {images.map((img, i) => (
        <div
          key={i}
          style={{ transition: 'opacity 1.5s ease-in-out' }}
          className={`absolute inset-0 ${i === current ? 'opacity-100 scale-105' : 'opacity-0 scale-100'} transition-transform duration-[5s]`}
        >
          <img src={img} className="w-full h-full object-cover blur-[4px] brightness-[0.45]" alt="Teacher" />
        </div>
      ))}
    </div>
  );
};

const FeatureCard: React.FC<{ icon: string; title: string; description: string; detail: string }> = ({ icon, title, description, detail }) => {
  const { theme } = useTheme();
  const colors = THEME_COLORS[theme];
  const [isExpanded, setIsExpanded] = useState(false);

  return (
    <div 
      onClick={() => setIsExpanded(!isExpanded)}
      className={`${colors.card} p-6 md:p-10 rounded-[2rem] md:rounded-[2.5rem] border ${colors.border} shadow-xl hover:shadow-2xl transition-all cursor-pointer transform hover:-translate-y-1 group`}
    >
      <div className="flex justify-between items-start mb-4 md:mb-6">
        <span className="text-4xl md:text-5xl">{icon}</span>
        <span className="text-lg md:text-xl opacity-0 group-hover:opacity-100 transition-opacity">ℹ️</span>
      </div>
      <h3 className={`text-2xl md:text-3xl font-black mb-3 md:mb-4 ${colors.text}`}>{title}</h3>
      <p className={`${colors.muted} text-lg md:text-xl leading-relaxed`}>{description}</p>
      
      {isExpanded && (
        <div className={`mt-4 md:mt-6 pt-4 md:pt-6 border-t ${colors.border} animate-fadeIn`}>
          <p className="text-base md:text-lg opacity-90 leading-relaxed italic text-blue-500 font-bold">{detail}</p>
        </div>
      )}
    </div>
  );
};

const Community: React.FC = () => {
  const { theme } = useTheme();
  const { user, isLoggedIn, login, isLoggingIn, authError } = useAuth();
  const colors = THEME_COLORS[theme];
  const [posts, setPosts] = useState<any[]>([]);
  const [newPost, setNewPost] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const q = query(collection(db, 'posts'), orderBy('createdAt', 'desc'), limit(50));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setPosts(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    }, (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'posts');
      } catch {
        // Logged with full context
      }
    });
    return () => unsubscribe();
  }, []);

  const handlePost = async () => {
    if (!newPost.trim() || !user) return;
    setIsSubmitting(true);
    try {
      await addDoc(collection(db, 'posts'), {
        authorId: user.uid,
        authorName: user.displayName,
        authorRole: user.role === 'admin' ? 'مدير المنصة' : 'معلم مبدع',
        authorAvatar: user.photoURL,
        content: newPost,
        likes: 0,
        createdAt: new Date().toISOString()
      });
      setNewPost('');
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'posts');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 md:space-y-16 animate-fadeIn py-6 md:py-10">
      <div className="text-center space-y-4 px-4">
        <h1 className="text-4xl md:text-6xl font-black">ملتقى المبدعين</h1>
        <p className="text-xl md:text-2xl opacity-60">مساحة لمشاركة التجارب الناجحة والدروس الملهمة بين المعلمين</p>
      </div>

      {isLoggedIn ? (
        <div className={`${colors.card} p-6 md:p-10 rounded-[2rem] md:rounded-[3rem] shadow-xl border ${colors.border} mx-4`}>
          <textarea 
            className="w-full p-4 md:p-8 rounded-[1.5rem] md:rounded-[2rem] border-none focus:ring-2 focus:ring-blue-500 text-xl md:text-2xl bg-transparent outline-none resize-none" 
            placeholder="ما هو إنجازك التربوي لليوم؟ شاركه مع زملائك..."
            rows={3}
            value={newPost}
            onChange={(e) => setNewPost(e.target.value)}
          ></textarea>
          <div className="flex flex-col sm:flex-row justify-between items-center mt-6 pt-6 border-t border-dashed border-gray-200 dark:border-gray-700 gap-4">
            <div className="flex gap-4 md:gap-6">
              <button className="p-2 md:p-3 opacity-70 hover:opacity-100 flex items-center gap-2 text-lg md:text-xl">🖼️ <span className="hidden md:inline">صورة</span></button>
              <button className="p-2 md:p-3 opacity-70 hover:opacity-100 flex items-center gap-2 text-lg md:text-xl">📁 <span className="hidden md:inline">خطة درس</span></button>
            </div>
            <button 
              onClick={handlePost}
              disabled={isSubmitting || !newPost.trim()}
              className={`w-full sm:w-auto px-8 md:px-12 py-3 md:py-4 rounded-full text-white font-black text-lg md:text-xl transition-all hover:scale-105 shadow-lg ${theme === 'day' ? 'bg-blue-600' : 'bg-orange-600'} disabled:opacity-50`}
            >
              {isSubmitting ? 'جاري النشر...' : 'نشر المشاركة'}
            </button>
          </div>
        </div>
      ) : (
        <div className={`${colors.card} p-6 md:p-8 rounded-[2rem] border ${colors.border} mx-4 text-center space-y-4`}>
          <p className={`text-lg md:text-xl font-bold ${colors.muted}`}>لمشاركة تجاربك في ملتقى المبدعين، سجّل دخولك بحساب غوغل.</p>
          {authError && (
            <p className="text-red-500 text-sm font-bold">{authError}</p>
          )}
          <button
            onClick={login}
            disabled={isLoggingIn}
            className={`inline-flex px-8 py-3 rounded-full text-white font-black text-lg shadow-lg hover:scale-105 transition-all disabled:opacity-60 ${theme === 'day' ? 'bg-blue-600' : 'bg-orange-600'}`}
          >
            {isLoggingIn ? 'جاري تسجيل الدخول...' : 'الدخول بحساب غوغل للمشاركة'}
          </button>
        </div>
      )}

      <div className="space-y-6 md:space-y-10 px-4">
        {posts.map((post, idx) => (
          <div key={post.id || idx} className={`${colors.card} p-6 md:p-12 rounded-[2rem] md:rounded-[3.5rem] shadow-xl border ${colors.border} transition-all hover:scale-[1.01]`}>
            <div className="flex items-center gap-4 md:gap-6 mb-6 md:mb-8">
              <img src={post.authorAvatar || `https://i.pravatar.cc/150?u=${post.authorId}`} className="w-14 h-14 md:w-20 md:h-20 rounded-2xl md:rounded-3xl border-4 border-orange-500/20" alt={post.authorName} />
              <div>
                <h4 className="text-xl md:text-3xl font-black">{post.authorName}</h4>
                <p className="text-sm md:text-lg opacity-60 font-bold">{post.authorRole} • {post.createdAt ? new Date(post.createdAt).toLocaleDateString('ar-EG') : ''}</p>
              </div>
            </div>
            <p className="text-xl md:text-3xl leading-[1.6] mb-6 md:mb-8 font-medium">{post.content}</p>
            <div className="flex gap-6 md:gap-10 border-t dark:border-gray-800 pt-6 md:pt-8 opacity-70 font-black text-lg md:text-xl">
              <button className="hover:text-red-500 transition-colors flex items-center gap-2 md:gap-3">❤️ {post.likes || 0} <span className="hidden sm:inline">إعجاب</span></button>
              <button className="hover:text-blue-500 transition-colors flex items-center gap-2 md:gap-3">💬 <span className="hidden sm:inline">تعليق</span></button>
              <button className="hover:text-teal-500 transition-colors flex items-center gap-2 md:gap-3">🔄 <span className="hidden sm:inline">مشاركة</span></button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

const Guide: React.FC = () => {
  const { theme } = useTheme();
  const colors = THEME_COLORS[theme];
  
  const methods = [
    {
      title: 'منهجية STEAM',
      focus: 'تكامل العلوم والتكنولوجيا والهندسة والفن والرياضيات.',
      benefit: 'تنمية التفكير النقدي وحل المشكلات الحقيقية عبر المشاريع.',
      icon: '🚀'
    },
    {
      title: 'التعليم الجامع (Inclusive)',
      focus: 'تكييف البيئة التعليمية لتناسب كافة القدرات.',
      benefit: 'ضمان عدم ترك أي طالب خلف الركب، وتوفير بدائل حسية وبصرية.',
      icon: '🌍'
    },
    {
      title: 'مونتيسوري (Montessori)',
      focus: 'التعلم الذاتي، الاستقلالية، والتركيز على الحواس.',
      benefit: 'تطوير شخصية الطفل ومهارات الحياة عبر تجارب يدوية ملموسة.',
      icon: '🧩'
    },
    {
      title: 'التعلم بالمشاريع (PBL)',
      focus: 'تحويل المنهج إلى سلسلة من التساؤلات والبحث الميداني.',
      benefit: 'ربط الطالب بالواقع وزيادة دافعية التعلم عبر نتائج ملموسة.',
      icon: '🏗️'
    },
    {
      title: 'الصف المقلوب (Flipped)',
      focus: 'التعلم النظري في المنزل والتطبيق العملي في الصف.',
      benefit: 'استغلال وقت الحصة في النقاشات العميقة والأنشطة بدلاً من التلقين.',
      icon: '🔄'
    },
    {
      title: 'التعلم باللعب (Gamification)',
      focus: 'تحويل الأهداف التعليمية إلى مستويات وتحديات ومكافآت.',
      benefit: 'رفع مستوى الدوبامين والتحفيز الذاتي لدى الطلاب بشكل غير مسبوق.',
      icon: '🎮'
    }
  ];

  return (
    <div className="max-w-6xl mx-auto space-y-12 md:space-y-20 animate-fadeIn py-6 md:py-10 px-4">
      <div className="text-center space-y-4 md:space-y-6">
        <h1 className="text-4xl md:text-6xl font-black">موسوعة المعلم العصري</h1>
        <p className="text-xl md:text-2xl opacity-60 max-w-3xl mx-auto">نظرة عميقة على أحدث الفلسفات التربوية وكيفية دمجها في حصتك الدراسية بذكاء</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-12">
        {methods.map((m, idx) => (
          <div key={idx} className={`${colors.card} p-8 md:p-12 rounded-[2.5rem] md:rounded-[4rem] border-2 shadow-2xl relative overflow-hidden group transition-all hover:translate-y-[-10px] ${colors.border}`}>
            <div className={`absolute -right-16 -top-16 w-56 h-56 rounded-full opacity-5 transition-transform group-hover:scale-150 ${theme === 'day' ? 'bg-blue-600' : 'bg-orange-600'}`}></div>
            
            <div className="flex items-center gap-4 md:gap-6 mb-6 md:mb-8">
              <span className="text-5xl md:text-6xl">{m.icon}</span>
              <h3 className={`text-2xl md:text-4xl font-black ${theme === 'day' ? 'text-blue-600' : 'text-orange-500'}`}>{m.title}</h3>
            </div>
            
            <div className="space-y-6 md:space-y-8">
              <div>
                <h5 className="text-sm md:text-xl font-black mb-2 md:mb-3 opacity-40 uppercase tracking-widest">التركيز الأساسي:</h5>
                <p className="text-xl md:text-2xl font-black leading-relaxed">{m.focus}</p>
              </div>
              <div>
                <h5 className="text-sm md:text-xl font-black mb-2 md:mb-3 opacity-40 uppercase tracking-widest">الفائدة التربوية:</h5>
                <p className="text-xl md:text-2xl font-black leading-relaxed">{m.benefit}</p>
              </div>
              <button className={`w-full py-4 md:py-5 rounded-[1.5rem] md:rounded-[2rem] border-4 border-dashed font-black text-lg md:text-xl transition-all hover:bg-current hover:text-white ${theme === 'day' ? 'border-blue-100 text-blue-600 hover:text-white' : 'border-orange-900/40 text-orange-500 hover:text-white'}`}>
                استكشف استراتيجيات التطبيق العملي
              </button>
            </div>
          </div>
        ))}
      </div>

      <div className={`p-8 md:p-16 rounded-[2.5rem] md:rounded-[4rem] text-center space-y-6 md:space-y-8 ${theme === 'day' ? 'bg-blue-600 text-white' : 'bg-orange-600 text-white shadow-orange-500/20 shadow-2xl'}`}>
          <h2 className="text-3xl md:text-5xl font-black">هل تود المساهمة في الدليل؟</h2>
          <p className="text-lg md:text-2xl max-w-3xl mx-auto opacity-90 leading-relaxed">نحن نؤمن بأن كل معلم لديه سر خاص في إيصال المعلومة. شاركنا أسلوبك لنتعلمه منك.</p>
          <button className="bg-white text-slate-900 px-10 md:px-16 py-4 md:py-6 rounded-full text-xl md:text-2xl font-black shadow-xl hover:scale-105 transition-all">تواصل مع الفريق التربوي</button>
      </div>
    </div>
  );
};

const Profile: React.FC = () => {
  const { theme } = useTheme();
  const { savedPlans, user, isLoggedIn, login, isLoggingIn, authError } = useAuth();
  const colors = THEME_COLORS[theme];

  if (!isLoggedIn) {
    return (
      <div className="max-w-2xl mx-auto py-16 px-4 text-center">
        <div className={`${colors.card} p-10 md:p-14 rounded-[2.5rem] shadow-xl border ${colors.border} space-y-6`}>
          <h2 className={`text-3xl md:text-4xl font-black ${colors.text}`}>الملف الشخصي</h2>
          <p className={`text-lg md:text-xl ${colors.muted}`}>اربط حساب غوغل الخاص بك لعرض ملفك الشخصي وخطط الدروس المحفوظة في أرشيفك.</p>
          {authError && (
            <p className="text-red-500 text-sm font-bold">{authError}</p>
          )}
          <button
            onClick={login}
            disabled={isLoggingIn}
            className={`inline-flex px-10 py-4 rounded-full text-white font-black text-xl shadow-lg hover:scale-105 transition-all disabled:opacity-60 ${theme === 'day' ? 'bg-blue-600' : 'bg-orange-600'}`}
          >
            {isLoggingIn ? 'جاري تسجيل الدخول...' : 'ربط حساب غوغل'}
          </button>
        </div>
      </div>
    );
  }
  
  return (
    <div className="max-w-6xl mx-auto py-6 md:py-10 animate-fadeIn space-y-8 md:space-y-16 px-4">
      <div className={`${colors.card} rounded-[2.5rem] md:rounded-[4rem] p-8 md:p-16 shadow-2xl border ${colors.border} relative overflow-hidden flex flex-col md:flex-row items-center gap-8 md:gap-16`}>
        <div className="w-full md:w-2/3 text-center md:text-right space-y-4 md:space-y-6 order-2 md:order-1">
           <h2 className={`text-4xl md:text-7xl font-black ${colors.text}`}>{user?.displayName || 'معلم مبدع'}</h2>
           <p className="text-orange-500 font-black text-2xl md:text-4xl">{user?.specialization || 'تكنولوجيا المعلومات والذكاء الاصطناعي'}</p>
           <p className={`${colors.muted} text-lg md:text-2xl leading-relaxed max-w-2xl mx-auto md:mx-0`}>مطور المحتوى التعليمي والتقني الشغوف بالإبداع وتوظيف الذكاء الاصطناعي في خدمة المعلم العربي.</p>
           
           <div className="flex flex-wrap justify-center md:justify-end gap-4 md:gap-10 pt-6 md:pt-10">
              <div className={`${theme === 'day' ? 'bg-orange-50' : 'bg-gray-800'} p-6 md:p-10 rounded-[2rem] md:rounded-[3rem] flex-1 min-w-[140px] md:w-56 text-center shadow-md`}>
                 <p className="text-4xl md:text-6xl font-black text-orange-500">92%</p>
                 <p className={`text-sm md:text-lg font-black opacity-40 uppercase tracking-widest mt-2 md:mt-3`}>مؤشر الأثر</p>
              </div>
              <div className={`${theme === 'day' ? 'bg-blue-50' : 'bg-gray-800'} p-6 md:p-10 rounded-[2rem] md:rounded-[3rem] flex-1 min-w-[140px] md:w-56 text-center shadow-md`}>
                 <p className={`text-4xl md:text-6xl font-black ${theme === 'day' ? 'text-blue-600' : 'text-white'}`}>{savedPlans.length}</p>
                 <p className={`text-sm md:text-lg font-black opacity-40 uppercase tracking-widest mt-2 md:mt-3`}>خطط منجزة</p>
              </div>
           </div>
        </div>
        
        <div className="relative order-1 md:order-2 group">
           <div className="w-48 h-48 md:w-80 md:h-80 rounded-[2.5rem] md:rounded-[4rem] overflow-hidden border-[8px] md:border-[12px] border-orange-500 shadow-2xl rotate-3 md:rotate-6 group-hover:rotate-0 transition-transform duration-700">
              <img src={user?.photoURL || "https://picsum.photos/seed/teacher/400"} className="w-full h-full object-cover" alt="User" />
           </div>
           <span className="absolute -bottom-4 -right-4 md:-bottom-8 md:-right-8 bg-blue-600 text-white px-6 md:px-10 py-2 md:py-4 rounded-full text-lg md:text-2xl font-black shadow-2xl">{user?.role === 'admin' ? 'مدير المنصة' : 'معلم خبير'}</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 md:gap-16">
         <div className={`${colors.card} p-8 md:p-14 rounded-[2.5rem] md:rounded-[4rem] shadow-xl border ${colors.border}`}>
            <h3 className={`text-3xl md:text-4xl font-black mb-8 md:mb-12 ${colors.text}`}>الكفايات التربوية</h3>
            <div className="space-y-8 md:space-y-12">
               <div className="space-y-3 md:space-y-5">
                  <div className={`flex justify-between text-xl md:text-2xl font-black ${colors.text}`}>
                     <span>تطبيقات STEAM</span>
                     <span>80%</span>
                  </div>
                  <div className="h-4 md:h-6 bg-gray-100 dark:bg-gray-800 rounded-full overflow-hidden">
                     <div className="h-full bg-blue-500 rounded-full" style={{width: '80%'}}></div>
                  </div>
               </div>
               <div className="space-y-3 md:space-y-5">
                  <div className={`flex justify-between text-xl md:text-2xl font-black ${colors.text}`}>
                     <span>التعليم الجامع والمبني على الفرد</span>
                     <span>65%</span>
                  </div>
                  <div className="h-4 md:h-6 bg-gray-100 dark:bg-gray-800 rounded-full overflow-hidden">
                     <div className="h-full bg-teal-500 rounded-full" style={{width: '65%'}}></div>
                  </div>
               </div>
               <div className="space-y-3 md:space-y-5">
                  <div className={`flex justify-between text-xl md:text-2xl font-black ${colors.text}`}>
                     <span>دمج التقنيات الناشئة</span>
                     <span>95%</span>
                  </div>
                  <div className="h-4 md:h-6 bg-gray-100 dark:bg-gray-800 rounded-full overflow-hidden">
                     <div className="h-full bg-orange-500 rounded-full" style={{width: '95%'}}></div>
                  </div>
               </div>
            </div>
         </div>

         <div className={`${colors.card} p-8 md:p-14 rounded-[2.5rem] md:rounded-[4rem] shadow-xl border ${colors.border} flex flex-col`}>
            <h3 className={`text-3xl md:text-4xl font-black mb-6 md:mb-10 w-full text-right ${colors.text}`}>أرشيف الإبداع</h3>
            
            <div className="flex-1 space-y-4 md:space-y-6 overflow-y-auto max-h-[350px] md:max-h-[450px] pr-2 md:pr-4 custom-scrollbar">
               {savedPlans.length > 0 ? (
                 savedPlans.map((plan, idx) => (
                   <div key={idx} className={`p-6 md:p-8 rounded-2xl md:rounded-3xl border flex justify-between items-center group transition-all hover:scale-[1.02] ${theme === 'day' ? 'bg-slate-50 border-slate-100 hover:bg-blue-50' : 'bg-gray-800/50 border-gray-700 hover:bg-orange-900/10'}`}>
                      <div>
                        <p className="text-xl md:text-3xl font-black">{plan.title}</p>
                        <p className="text-base md:text-lg opacity-50 mt-1">خطة ذكية معتمدة</p>
                      </div>
                      <span className="opacity-0 group-hover:opacity-100 transition-opacity font-black text-xl md:text-2xl text-blue-500">👁️</span>
                   </div>
                 ))
               ) : (
                 <div className="py-10 md:py-20 text-center opacity-40">
                    <span className="text-[60px] md:text-[100px] mb-4 md:mb-8 block">📂</span>
                    <p className="text-xl md:text-3xl font-bold">الأرشيف فارغ بانتظار إبداعك</p>
                    <Link to="/planner" className="text-blue-500 underline mt-4 md:mt-6 block text-xl md:text-2xl font-black">ابدأ الآن</Link>
                 </div>
               )}
            </div>
         </div>
      </div>
    </div>
  );
};

const Home: React.FC = () => {
  const { theme } = useTheme();
  const colors = THEME_COLORS[theme];
  return (
    <div className="space-y-12 md:space-y-24 py-4 md:py-10">
      <div className="relative h-[550px] md:h-[750px] flex items-center justify-center rounded-[2rem] md:rounded-[5rem] overflow-hidden shadow-2xl mx-auto max-w-7xl">
        <HeroSlider />
        <div className="relative z-10 text-center space-y-6 md:space-y-10 animate-fadeIn px-4 md:px-8">
          <h1 className="text-3xl md:text-9xl font-black leading-[1.2] md:leading-tight text-white drop-shadow-2xl">
            مستقبل التعليم <br/> يبدأ <span className="text-blue-400">بلمسة واحدة</span>
          </h1>
          <p className="text-base md:text-4xl text-white/95 max-w-4xl mx-auto leading-relaxed drop-shadow-xl font-medium px-2">
            معلم بلس ليس مجرد موقع تحضير، بل هو رفيقك المبدع الذي يدمج التكنولوجيا بالفن التربوي ليصنع فرقاً في حياة كل طالب.
          </p>
          <div className="flex flex-col sm:flex-row justify-center gap-3 md:gap-8 pt-4 md:pt-6 w-full max-w-[320px] mx-auto sm:max-w-none">
            <Link to="/planner" className="bg-blue-600 text-white px-6 md:px-16 py-3 md:py-6 rounded-2xl md:rounded-[2.5rem] text-lg md:text-3xl font-black shadow-2xl hover:scale-105 transition-all text-center">ابدأ التخطيط الذكي</Link>
            <Link to="/community" className="bg-white/15 backdrop-blur-2xl text-white border-2 md:border-4 border-white/40 px-6 md:px-16 py-3 md:py-6 rounded-2xl md:rounded-[2.5rem] text-lg md:text-3xl font-black hover:bg-white/25 transition-all text-center">استكشف الملتقى</Link>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 md:gap-12 px-4">
         <FeatureCard 
            icon="🚀" 
            title="تقنيات STEAM" 
            description="دمج العلوم والتكنولوجيا والهندسة والفنون والرياضيات في خطة واحدة متماسكة."
            detail="نحول الدرس من مجرد 'شرح' إلى 'تحدي هندسي' ينمي عقل المهندس الصغير."
         />
         <FeatureCard 
            icon="🌍" 
            title="التعليم الجامع" 
            description="تخصيص كامل لذوي الاحتياجات وصعوبات التعلم لضمان وصول المعرفة للجميع."
            detail="لا طالب يُترك خلف الركب. خططنا تتكيف مع سرعة التعلم وقدرة الاستيعاب لكل طالب."
         />
         <FeatureCard 
            icon="💡" 
            title="رؤى عميقة" 
            description="دليل معرفي يجعلك متمكناً من كل زوايا الدرس والتعامل مع الأسئلة غير المتوقعة."
            detail="نزودك بالخلفية التاريخية والفلسفية للمواضيع لتكون المرجع الأول لطلابك."
         />
         <FeatureCard 
            icon="🧩" 
            title="مونتيسوري" 
            description="التعلم القائم على الاستقلالية والتجربة اليدوية داخل الصف."
            detail="تطبيق أدوات الركن الحسي والعملي حتى في المدارس التقليدية."
         />
         <FeatureCard 
            icon="🏗️" 
            title="التعلم بالمشاريع" 
            description="حل مشكلات حقيقية من خلال مشاريع غامرة طويلة الأمد."
            detail="تحويل المنهج المدرسي إلى رحلة بحث ميداني تنتهي بمنتج ملموس."
         />
         <FeatureCard 
            icon="🎭" 
            title="التلعيب التربوي" 
            description="تحويل الدرس إلى لعبة أو مغامرة لا تنسى لرفع دافعية التعلم."
            detail="استخدام الميكانيكيات النفسية للألعاب لضمان تركيز 100% من الطلاب."
         />
      </div>
    </div>
  );
};

const AppContent: React.FC = () => {
  const { isAuthReady } = useAuth();
  const [result, setResult] = useState<any>(null);

  if (!isAuthReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-[#0a0a0a]">
        <div className="text-center space-y-4">
          <div className="w-16 h-16 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto"></div>
          <p className="text-2xl font-black opacity-60">جاري التحميل...</p>
        </div>
      </div>
    );
  }

  return (
    <Layout>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/planner" element={
          <div className="max-w-5xl mx-auto space-y-16 px-4">
            <LessonPlannerForm onResult={setResult} />
            <LessonPlanDisplay data={result} />
          </div>
        } />
        <Route path="/community" element={<Community />} />
        <Route path="/guide" element={<Guide />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </Layout>
  );
};

const App: React.FC = () => {
  return (
    <AuthProvider>
      <ThemeProvider>
        <Router>
          <AppContent />
        </Router>
      </ThemeProvider>
    </AuthProvider>
  );
};

export default App;
