/* Sacchi Flyier customer authentication — Supabase Auth */
"use strict";
(() => {
  const SUPABASE_URL = "https://bpkrlruhgcrxdphidixc.supabase.co";
  const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_Jjh-w4MRIqIk8Y6_NcJXjw_q6Z0cngG";
  const message = document.getElementById("authMessage");
  const showMessage = (text, type="") => { if(message){message.textContent=text;message.className="auth-message"+(type?" "+type:"");} };
  const remember = document.getElementById("rememberMe");
  const sessionStorageAdapter = {getItem:key=>sessionStorage.getItem(key),setItem:(key,value)=>sessionStorage.setItem(key,value),removeItem:key=>sessionStorage.removeItem(key)};
  const client = window.supabase?.createClient(SUPABASE_URL,SUPABASE_PUBLISHABLE_KEY,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true,storage:remember?.checked?localStorage:sessionStorageAdapter}});
  const busy=(button,on,label)=>{if(!button)return;button.disabled=on;if(on){button.dataset.label=button.textContent;button.textContent=label;}else{button.textContent=button.dataset.label||label;}};
  if(!client){showMessage("Account services are temporarily unavailable. Please try again later.","error");return;}
  document.querySelectorAll("[data-toggle-password]").forEach(button=>button.addEventListener("click",()=>{const input=document.getElementById(button.dataset.togglePassword);if(!input)return;const visible=input.type==="password";input.type=visible?"text":"password";button.textContent=visible?"Hide":"Show";button.setAttribute("aria-label",visible?"Hide password":"Show password");}));
  document.getElementById("signupForm")?.addEventListener("submit",async event=>{
    event.preventDefault();const name=document.getElementById("fullName").value.trim(),email=document.getElementById("signupEmail").value.trim(),password=document.getElementById("signupPassword").value,confirm=document.getElementById("confirmPassword").value,button=document.getElementById("signupButton");
    if(password.length<8){showMessage("Password must contain at least 8 characters.","error");return;}if(password!==confirm){showMessage("Your passwords do not match.","error");return;}
    busy(button,true,"Creating Account...");showMessage("Creating your account...");
    try{const {data,error}=await client.auth.signUp({email,password,options:{data:{full_name:name},emailRedirectTo:"https://sacchiflyier.in/login.html"}});if(error)throw error;if(data.session){showMessage("Your account is ready. Welcome to Sacchi Flyier.","success");window.location.href="account.html";}else{showMessage("Registration successful. Check your email and confirm your address before logging in.","success");event.target.reset();}}
    catch(error){showMessage(error.message||"Unable to create your account.","error");}finally{busy(button,false,"Create Account");}
  });
  document.getElementById("loginForm")?.addEventListener("submit",async event=>{
    event.preventDefault();const email=document.getElementById("loginEmail").value.trim(),password=document.getElementById("loginPassword").value,button=document.getElementById("loginButton");
    busy(button,true,"Logging In...");showMessage("Checking your account...");
    try{const {data,error}=await client.auth.signInWithPassword({email,password});if(error)throw error;if(!data.session)throw new Error("Login could not be completed. Please try again.");showMessage("Login successful. Welcome back.","success");window.location.replace("account.html");}
    catch(error){showMessage(error.message||"Login failed. Check your email and password.","error");}finally{busy(button,false,"Log In");}
  });
  document.getElementById("forgotPassword")?.addEventListener("click",async()=>{const email=document.getElementById("loginEmail").value.trim();if(!email){showMessage("Enter your email address in the Login section first.","error");document.getElementById("loginEmail").focus();return;}showMessage("Sending password reset email...");try{const {error}=await client.auth.resetPasswordForEmail(email,{redirectTo:"https://sacchiflyier.in/reset-password.html"});if(error)throw error;showMessage("If an account exists for this email, a password reset link has been sent.","success");}catch(error){showMessage(error.message||"Unable to send the reset email.","error");}});

  const resetForm=document.getElementById("resetPasswordForm");
  if(resetForm){
    let recoveryReady=false;
    const setRecoveryReady=()=>{recoveryReady=true;resetForm.hidden=false;showMessage("Choose a new password for your Sacchi Flyier account.");};
    client.auth.onAuthStateChange((event,session)=>{if(event==="PASSWORD_RECOVERY"&&session)setRecoveryReady();});
    if(window.location.hash.includes("error=")||new URLSearchParams(window.location.search).has("error")){showMessage("This password reset link is invalid or expired. Please request a new one from the login page.","error");}
    resetForm.addEventListener("submit",async event=>{
      event.preventDefault();
      if(!recoveryReady){showMessage("Open this page using the latest password reset link from your email.","error");return;}
      const password=document.getElementById("newPassword").value;
      const confirm=document.getElementById("confirmNewPassword").value;
      const button=document.getElementById("resetPasswordButton");
      if(password.length<8){showMessage("Your new password must contain at least 8 characters.","error");return;}
      if(password!==confirm){showMessage("Your passwords do not match.","error");return;}
      busy(button,true,"Updating Password...");
      try{
        const {error}=await client.auth.updateUser({password});
        if(error)throw error;
        showMessage("Your password has been updated successfully. Redirecting to login...","success");
        recoveryReady=false;
        await client.auth.signOut();
        setTimeout(()=>{window.location.href="login.html?password-updated=1";},1200);
      }catch(error){showMessage(error.message||"Unable to update your password. Please try again.","error");}
      finally{busy(button,false,"Reset Password");}
    });
  }
  document.getElementById("year").textContent=String(new Date().getFullYear());
})();