import React from "react";
import {
  MapPin,
  Settings,
  LogOut,
  Send,
  Volume2,
  MessageCircle,
  X,
  Cloud,
  Thermometer,
  Droplets,
  Wind,
  Sun,
  Moon,
} from "lucide-react";

import { QRCodeCanvas } from "qrcode.react";
import { motion } from "framer-motion";
import toast, { Toaster } from "react-hot-toast";
import Spinner from "./components/Spinner"; 



// Utility to strip emojis and non-ASCII for QR code
const stripEmojis = (text) => text.replace(/[^\x00-\x7F]+/g, "");

class App extends React.Component {
  constructor(props) {
    super(props);
    this.state = {
      language: "English",
      selectedDistrict: "",
      selectedCrop: "",
      selectedSoilType: "",
      advice: "",
      phoneNumber: "",
      chatQuestion: "",
      chatResponse: "",
      loadingAdvice: false,
      darkMode: false,
      chatbotLoading: false,
      adviceSentNotice: "",
      activeSection: "",
    };

    this.districts = ["Maseru", "Leribe", "Mafeteng", "Quthing"];
    this.crops = ["Maize", "Sorghum", "Beans", "Wheat"];
    this.soilTypes = ["Clay", "Sandy", "Loamy"];

    this.weatherData = {
      temperature: "22°C",
      rainfall: "12mm",
      humidity: "65%",
      condition: "Partly Cloudy",
    };

    this.translations = {
      English: {
        title: "Smart Agricultural Advisory",
        farmerInput: "Farmer Input",
        selectDistrict: "Select District",
        selectCrop: "Select Crop",
        soilType: "Soil Type (optional)",
        phoneNumber: "Phone Number",
        getAdvice: "Get Advice (and SMS)",
        loading: "Loading...",
        farmingAdvice: "Farming Advice",
        condition: "Condition",
        temperature: "Temperature",
        rainfall: "Rainfall",
        humidity: "Humidity",
        advicePlaceholder: "Advice will appear here...",
        sendSMS: "Re-send SMS",
        listen: "Listen",
        askQuestion: "Ask a Question",
        typeQuestion: "Type your question...",
        getAnswer: "Get Answer",
        chatbotLoading: "Fetching answer...",
        qrCode: "Advice QR Code",
        smsBannerSuccess: "Advice generated. SMS is being sent.",
        smsBannerMissing: "Advice generated. Add a phone number to receive SMS.",
      },
      Sesotho: {
        title: "Keletso ea Temo e Boetseng",
        farmerInput: "Boitsebiso ba Mofali",
        selectDistrict: "Khetha Setereke",
        selectCrop: "Khetha Sefate",
        soilType: "Mofuta oa Mobu (boikhethelo)",
        phoneNumber: "Nomoro ea Fono",
        getAdvice: "Fumana Keletso (le SMS)",
        loading: "E kenya...",
        farmingAdvice: "Keletso ea Lijalo",
        condition: "Boemo",
        temperature: "Mocheso",
        rainfall: "Pula",
        humidity: "Mongobo",
        advicePlaceholder: "Keletso e tla hlaha mona...",
        sendSMS: "Romela SMS hape",
        listen: "Mamela",
        askQuestion: "Botsang Potso",
        typeQuestion: "Ngola potso ea hau...",
        getAnswer: "Fumana Karabo",
        chatbotLoading: "Ho fumana karabo...",
        qrCode: "QR Code ea Keletso",
        smsBannerSuccess: "Keletso e hlahisitsoe. SMS e ea romelloa.",
        smsBannerMissing: "Keletso e hlahisitsoe. Kenya nomoro ea fono ho fumana SMS.",
      },
    };
  }

  shortenSMS = (text) => {
    if (!text) return "";
    return text.length > 150 ? text.slice(0, 147) + "..." : text;
  };

  handleGetAdvice = () => {
    const { selectedDistrict, selectedCrop, selectedSoilType, phoneNumber, language } = this.state;

    if (!selectedDistrict || !selectedCrop) {
      this.setState({
        advice:
          language === "Sesotho"
            ? "Ka kopo khetha setereke le sefate ho fumana keletso."
            : "Please select both district and crop to get personalized advice.",
      });
      return;
    }

    if (!phoneNumber) {
      alert(
        language === "Sesotho"
          ? "❗Ka kopo kenya nomoro ea fono pele o fumana keletso."
          : "❗Please enter a phone number before getting advice."
      );
      return;
    }

    this.setState({ loadingAdvice: true, adviceSentNotice: "" });

    fetch("http://localhost:5000/generate_advice", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        district: selectedDistrict,
        crop: selectedCrop,
        soil: selectedSoilType || "Not specified",
        phone: phoneNumber,
      }),
    })
      .then((res) => res.json())
      .then((data) => {
        const adviceText = data.advice || "No advice returned.";
        this.setState({
          advice: adviceText,
          loadingAdvice: false,
          adviceSentNotice:
            phoneNumber
              ? this.translations[language].smsBannerSuccess
              : this.translations[language].smsBannerMissing,
        });

        // Auto-send SMS
        fetch("http://localhost:5000/send_sms", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            to: phoneNumber,
            message: this.shortenSMS(adviceText),
          }),
        })
          .then((res) => res.json())
          .then((result) => {
            if (result.status === "success" || result.success) {
              toast.success(language === "Sesotho" ? "✅ SMS e rometsoe!" : "✅ SMS sent!");
            } else {
              toast.error(result.error || "❌ SMS failed");
            }
          })
          .catch((err) => toast.error(err.message));
      })
      .catch((err) => {
        console.error(err);
        this.setState({
          advice: "Failed to fetch advice. Is the backend running?",
          loadingAdvice: false,
          adviceSentNotice: "",
        });
      });
  };

  handleSendSMS = () => {
    const { advice, phoneNumber, language } = this.state;

    if (!advice || !phoneNumber) {
      alert(
        language === "Sesotho"
          ? "❗Ka kopo hlahisa keletso le ho kenya nomoro ea fono e nepahetseng."
          : "❗Please generate advice and enter a valid phone number."
      );
      return;
    }

    fetch("http://localhost:5000/send_sms", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        to: phoneNumber,
        message: this.shortenSMS(advice),
      }),
    })
      .then((res) => res.json())
      .then((result) => {
        if (result.status === "success" || result.success) {
          toast.success(language === "Sesotho" ? "✅ SMS e rometsoe!" : "✅ SMS sent!");
        } else {
          toast.error(result.error || "❌ SMS failed");
        }
      })
      .catch((err) => toast.error(err.message));
  };

  handleVoiceOutput = () => {
    if (!this.state.advice) return;
    const speech = new SpeechSynthesisUtterance(this.state.advice);
    speech.lang = this.state.language === "Sesotho" ? "st-LS" : "en-US";
    window.speechSynthesis.speak(speech);
  };

  handleChatSubmit = () => {
    if (!this.state.chatQuestion.trim()) return;

    this.setState({ chatbotLoading: true });

    fetch("http://localhost:5000/chatbot", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question: this.state.chatQuestion }),
    })
      .then((res) => res.json())
      .then((data) => {
        this.setState(
          {
            chatResponse: data.answer || "No response.",
            chatbotLoading: false,
          },
          () => {
            const chatDiv = document.getElementById("chatResponseDiv");
            if (chatDiv) chatDiv.scrollIntoView({ behavior: "smooth" });
          }
        );
      })
      .catch((err) => {
        console.error(err);
        this.setState({
          chatResponse: "Failed to get response from chatbot.",
          chatbotLoading: false,
        });
      });
  };

  toggleDarkMode = () => {
    this.setState({ darkMode: !this.state.darkMode });
  };

  render() {
    const dark = this.state.darkMode;
    const t = this.translations[this.state.language];

    return (
      <div
        className={`min-h-screen transition-colors duration-500 ${
          dark
            ? "bg-darkbg text-gray-100"
            : "bg-farm bg-cover bg-center text-gray-900"
        }`}
      >
        <Toaster position="top-right" reverseOrder={false} />

        {/* NAVBAR */}
        <nav className={`${dark ? "bg-green-900" : "bg-green-600"} shadow-lg`}>
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex justify-between items-center">
            <h1 className="text-xl font-bold text-white">🌱 Smart Agri Dashboard</h1>
            <div className="flex gap-4">
              <a href="#farmer" className="text-white hover:underline">
                Farmer Input
              </a>
              <a href="#advice" className="text-white hover:underline">
                Advice
              </a>
              <a href="#chatbot" className="text-white hover:underline">
                Chatbot
              </a>
            </div>
          </div>
        </nav>

        {/* HERO Section */}
        <section
          className={`text-center py-6 sm:py-10 ${
            dark ? "bg-gray-900 text-gray-100" : "bg-green-50 text-gray-900"
          }`}
        >
          <h2 className="text-2xl sm:text-3xl font-bold">
            {this.state.language === "Sesotho"
              ? "Fumana keletso ea temo ka potlako"
              : "Get weather-based farming advice instantly"}
          </h2>
          <p className="mt-2 text-sm sm:text-base opacity-80 max-w-2xl mx-auto">
            {this.state.language === "Sesotho"
              ? "Kenya lintlha tsa hao 'me u fumane keletso ka kotloloho ka SMS."
              : "Enter your details and receive tailored advice directly on your phone via SMS."}
          </p>
        </section>

        {/* Top bar */}
        <header
          className={`shadow flex flex-col sm:flex-row justify-between items-center px-4 sm:px-6 py-3 sm:py-4 border-b ${
            dark ? "bg-gray-800 border-gray-700" : "bg-white border-gray-200"
          }`}
        >
          <div className="flex items-center gap-2 mb-2 sm:mb-0">
            <MapPin className="text-green-600" />
            <h1 className="text-lg sm:text-xl font-bold">{t.title}</h1>
          </div>
          <div className="flex items-center gap-2 sm:gap-4">
            <select
              className={`border rounded px-2 py-1 text-sm sm:text-base ${
                dark
                  ? "bg-gray-700 border-gray-600 text-gray-200"
                  : "bg-white border-gray-300 text-gray-900"
              }`}
              value={this.state.language}
              onChange={(e) => this.setState({ language: e.target.value })}
            >
              <option value="English">English</option>
              <option value="Sesotho">Sesotho</option>
            </select>

            <button
              onClick={this.toggleDarkMode}
              className="p-2 rounded-full bg-green-600 hover:bg-green-700 text-white"
              aria-label="Toggle theme"
            >
              {dark ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
            </button>

            <Settings className="w-5 h-5 cursor-pointer" />
            <LogOut className="w-5 h-5 cursor-pointer" />
          </div>
        </header>

        {/* Main layout */}
        <main className="max-w-7xl mx-auto px-4 py-6 grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
          {/* Farmer input */}
          <section
            id="farmer"
            className={`p-4 sm:p-6 rounded-lg shadow space-y-4 ${
              dark ? "bg-gray-800" : "bg-white"
            }`}
          >
            <h2 className="text-lg sm:text-xl font-semibold">{t.farmerInput}</h2>

            {/* District dropdown */}
            <div className="relative">
              <label className="flex items-center gap-2 mb-1">
                <MapPin className="text-green-600" />
                {t.selectDistrict}
              </label>
              <select
                className={`w-full border rounded px-2 py-1 pl-8 text-sm sm:text-base ${
                  dark
                    ? "bg-gray-700 border-gray-600 text-gray-200"
                    : "bg-white border-gray-300 text-gray-900"
                }`}
                value={this.state.selectedDistrict}
                onChange={(e) => this.setState({ selectedDistrict: e.target.value })}
              >
                <option value="">-- Choose --</option>
                {this.districts.map((d) => (
                  <option key={d}>{d}</option>
                ))}
              </select>
            </div>

            {/* Crop dropdown */}
            <div className="relative">
              <label className="flex items-center gap-2 mb-1">
                🌾 {t.selectCrop}
              </label>
              <select
                className={`w-full border rounded px-2 py-1 pl-8 text-sm sm:text-base ${
                  dark ? "bg-gray-700 border-gray-600 text-gray-200" : "bg-white border-gray-300 text-gray-900"
                }`}
                value={this.state.selectedCrop}
                onChange={(e) => this.setState({ selectedCrop: e.target.value })}
              >
                <option value="">-- Choose --</option>
                {this.crops.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </div>

            {/* Soil type dropdown */}
            <div className="relative">
              <label className="flex items-center gap-2 mb-1">
                🪴 {t.soilType}
              </label>
              <select
                className={`w-full border rounded px-2 py-1 pl-8 text-sm sm:text-base ${
                  dark ? "bg-gray-700 border-gray-600 text-gray-200" : "bg-white border-gray-300 text-gray-900"
                }`}
                value={this.state.selectedSoilType}
                onChange={(e) => this.setState({ selectedSoilType: e.target.value })}
              >
                <option value="">-- Choose --</option>
                {this.soilTypes.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </div>

            {/* Phone input */}
            <div>
              <label className="block mb-1">📱 {t.phoneNumber}</label>
              <input
                type="tel"
                value={this.state.phoneNumber}
                onChange={(e) => this.setState({ phoneNumber: e.target.value })}
                placeholder="+26659057391"
                className="w-full border rounded px-2 py-1 text-sm sm:text-base"
              />
              <p className="text-xs mt-1 opacity-70">
                {this.state.language === "Sesotho"
                  ? "Nomoro ena e tla sebelisoa ho romela SMS ka keletso hang-hang."
                  : "This number will be used to send the advice via SMS immediately."}
              </p>
            </div>

            {/* Get Advice button */}
             <button
  onClick={this.handleGetAdvice}
  className="w-full bg-green-600 text-white py-2 rounded hover:bg-green-700 disabled:opacity-60 flex items-center justify-center"
  disabled={this.state.loadingAdvice}
>
  {this.state.loadingAdvice ? <Spinner text={t.loading} /> : t.getAdvice}
</button>



            {this.state.adviceSentNotice && (
              <div className="mt-2 text-sm text-green-500">{this.state.adviceSentNotice}</div>
            )}
          </section>

          {/* Advice Result Card with motion */}
          <motion.section
            id="advice"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className={`p-4 sm:p-6 rounded-lg shadow-lg space-y-4 ${
              dark ? "bg-gray-800" : "bg-white"
            }`}
          >
            <h2 className="text-lg sm:text-xl font-semibold">{t.farmingAdvice}</h2>

            <div className="space-y-2">
              <p>{this.state.advice || t.advicePlaceholder}</p>

              {/* QR Code */}
              {this.state.advice && (
                <div>
                  <h3 className="text-sm sm:text-base font-medium">{t.qrCode}</h3>
                  <QRCodeCanvas value={stripEmojis(this.state.advice)} size={128} />
                </div>
              )}

              {/* Weather mini-widgets */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-2">
                <div className="flex flex-col items-center p-2 bg-green-50 rounded-lg shadow hover:scale-105 transition-transform duration-200">
                  <Thermometer className="w-6 h-6 text-green-600" />
                  <span>{t.temperature}</span>
                  <span>{this.weatherData.temperature}</span>
                </div>
                <div className="flex flex-col items-center p-2 bg-blue-50 rounded-lg shadow hover:scale-105 transition-transform duration-200">
                  <Droplets className="w-6 h-6 text-blue-600" />
                  <span>{t.rainfall}</span>
                  <span>{this.weatherData.rainfall}</span>
                </div>
                <div className="flex flex-col items-center p-2 bg-yellow-50 rounded-lg shadow hover:scale-105 transition-transform duration-200">
                  <Wind className="w-6 h-6 text-yellow-600" />
                  <span>{t.humidity}</span>
                  <span>{this.weatherData.humidity}</span>
                </div>
                <div className="flex flex-col items-center p-2 bg-gray-100 rounded-lg shadow hover:scale-105 transition-transform duration-200">
                  <Cloud className="w-6 h-6 text-gray-600" />
                  <span>{t.condition}</span>
                  <span>{this.weatherData.condition}</span>
                </div>
              </div>

              {/* Listen button */}
              {this.state.advice && (
                <button
                  onClick={this.handleVoiceOutput}
                  className="bg-green-600 text-white py-1 px-3 rounded hover:bg-green-700 mt-2"
                >
                  {t.listen}
                </button>
              )}

              {/* Resend SMS */}
              {this.state.advice && (
                <button
                  onClick={this.handleSendSMS}
                  className="bg-blue-600 text-white py-1 px-3 rounded hover:bg-blue-700 mt-2 ml-2"
                >
                  {t.sendSMS}
                </button>
              )}
            </div>
          </motion.section>

          {/* Chatbot Section */}
          <section
            id="chatbot"
            className={`p-4 sm:p-6 rounded-lg shadow space-y-4 ${
              dark ? "bg-gray-800" : "bg-white"
            }`}
          >
            <h2 className="text-lg sm:text-xl font-semibold">{t.askQuestion}</h2>

            <div className="flex flex-col space-y-2">
              <textarea
                className="w-full border rounded px-2 py-1 text-sm sm:text-base"
                rows={3}
                value={this.state.chatQuestion}
                onChange={(e) => this.setState({ chatQuestion: e.target.value })}
                placeholder={t.typeQuestion}
              />
              <button
                className="bg-green-600 text-white py-2 rounded hover:bg-green-700 disabled:opacity-60"
                onClick={this.handleChatSubmit}
                disabled={this.state.chatbotLoading}
              >
                {this.state.chatbotLoading ? <Spinner text={t.chatbotLoading} /> : t.getAnswer}

              </button>

              {this.state.chatResponse && (
                <div
                  id="chatResponseDiv"
                  className="mt-2 p-2 rounded bg-gray-100 dark:bg-gray-700"
                >
                  {this.state.chatResponse}
                </div>
              )}
            </div>
          </section>
        </main>
      </div>
    );
  }
}

export default App;
