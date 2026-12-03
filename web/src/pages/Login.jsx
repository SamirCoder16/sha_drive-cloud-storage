import { useSelector, useDispatch } from "react-redux";
import { UserIcon, MailIcon, LockIcon } from "lucide-react";
import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Input } from "../components/ui/Input";
import { Button } from "../components/ui/Button";
import { loginUser, registerUser } from "../store/slices/user_session.js";
import toast from "react-hot-toast";

const Login = ({ mode = "login" }) => {
  const dispatch = useDispatch();

  // Redux state access
  const { loading, error } = useSelector((state) => state.userSession);

  const currentYear = new Date().getFullYear();

  const isRegister = mode === "register";
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
  });

  function updateFormData(key, value) {
    setFormData((prev) => ({
      ...prev,
      [key]: value,
    }));
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (isRegister) {
        await dispatch(
          registerUser({
            name: formData.name,
            email: formData.email,
            password: formData.password,
          }),
        ).unwrap(); // unwrap() is used to get the actual result of the async thunk, and it will throw an error if the thunk was rejected.
        toast.success("Account created successfully!");
      } else {
        await dispatch(
          loginUser({
            email: formData.email,
            password: formData.password,
          }),
        ).unwrap();
        toast.success("Your workspace is ready");
      }
      navigate("/");
    } catch (error) {
      toast.error(error || "An error occurred. Please try again.");
    }
  };

  return (
    <div className="min-h-screen text-zinc-900 flex flex-col md:flex-row">
      {/* left hero brand panel */}
      <div
        className="md:w-1/2 p-8 md:p-12 lg:p-16 bg-linear-to-br from-orange-50 via-zinc-100 to-red-50 border-b md:border-b-0 md:border-r border-zinc-200
      flex flex-col justify-between relative overflow-hidden"
      >
        <div className="absolute inset-0 bg-[url('/pattern.svg')]"></div>
        <div className="relative z-10 flex items-center gap-3">
          <img src="logo.svg" alt="logo" className="max-h-9" />
          <span className="text-4xl font-medium uppercase text-zinc-900">
            Sha<span className="text-[#F54900]">Drive</span>
          </span>
        </div>

        <div className="relative z-10 my-12 space-y-6">
          <h2 className="text-2xl md:text-4xl lg:text-5xl tracking-tight text-zinc-900 leading-tight">
            Secure , Simple & Fast <br />{" "}
            <span className="text-[#F54900] font-bold">Cloud Storage.</span>
          </h2>
          <p className="text-sm md:text-base text-zinc-600 max-w-md leading-relaxed">
            Store your files securely in our drive, organize into folders, share
            with permissions and across anywhere
          </p>
        </div>

        <div className="relative z-10 text-sm text-zinc-500">
          &copy; {"  "}
          <span className="text-[#F54900]">{currentYear}</span>
          {"  "}
          samirparvez48@gmail.com All rights reserved.
        </div>
      </div>

      {/* right auth form */}
      <div className="md:w-1/2 p-8 md:p-12 lg:p-16 flex items-center justify-center bg-white">
        <div className="w-full max-w-md space-y-6 animate-fade-in">
          <div>
            <h3 className="text-2xl font-medium text-zinc-900">
              {isRegister ? "Create an account" : "Sign in to your account"}
            </h3>
            <p className="text-sm mt-1 text-zinc-500">
              {isRegister
                ? "Enter your details below to get started with 1 GB free storage"
                : "Enter your credentials to access your drive"}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {isRegister && (
              <Input
                label="Full Name"
                icon={UserIcon}
                placeholder="John Doe"
                value={formData.name}
                onChange={(e) => updateFormData("name", e.target.value)}
                required
              />
            )}

            <Input
              label="Email Address"
              type="email"
              icon={MailIcon}
              placeholder="john@example.com"
              value={formData.email}
              onChange={(e) => updateFormData("email", e.target.value)}
              required
            />

            <Input
              label="Password"
              type="password"
              icon={LockIcon}
              placeholder="••••••••"
              value={formData.password}
              onChange={(e) => updateFormData("password", e.target.value)}
              required
            />

            <Button
              type="submit"
              variant="primary"
              className="w-full py-3"
              isLoading={loading}
            >
              <span className="font-medium text-base">
                {isRegister ? "Create Account" : "Sign In"}
              </span>
            </Button>
          </form>

          <div className="pt-2 text-center">
            {isRegister ? (
              <p className="text-xs text-zinc-600">
                Already have an account?{" "}
                <Link
                  to="/login"
                  className="text-[#F54900] font-semibold hover:underline"
                >
                  Sign in here
                </Link>
              </p>
            ) : (
              <p className="text-xs text-zinc-600">
                Dont have an account?{" "}
                <Link
                  to="/register"
                  className="text-[#F54900] font-semibold hover:underline"
                >
                  Create an account
                </Link>
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
