/* Sacchi Flyier customer authentication — Supabase Auth */
"use strict";
(() => {
  const SUPABASE_URL = "https://bpkrlruhgcrxdphidixc.supabase.co";
  const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_Jjh-w4MRIqIk8Y6_NcJXjw_q6Z0cngG";
  const message = document.getElementById("authMessage");
  const showMessage = (text, type="") => { if(message){message.textContent=text;message.className="auth-message"+(type?" "+type:"");} };
  // Use the same persistent browser storage on login, signup, and account pages.
  // The account page uses Supabase default localStorage; mixing sessionStorage
  // here can make the account page see a missing or stale session.
  const client = window.supabase?.createClient(SUPABASE_URL,SUPABASE_PUBLISHABLE_KEY,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true},global:{headers:{apikey:SUPABASE_PUBLISHABLE_KEY}}});
  const busy=(button,on,label)=>{if(!button)return;button.disabled=on;if(on){button.dataset.label=button.textContent;button.textContent=label;}else{button.textContent=button.dataset.label||label;}};
  if(!client){showMessage("Account services are temporarily unavailable. Please try again later.","error");return;}
  document.querySelectorAll("[data-toggle-password]").forEach(button=>button.addEventListener("click",()=>{const input=document.getElementById(button.dataset.togglePassword);if(!input)return;const visible=input.type==="password";input.type=visible?"text":"password";button.textContent=visible?"Hide":"Show";button.setAttribute("aria-label",visible?"Hide password":"Show password");}));
  document.getElementById("signupForm")?.addEventListener("submit",async event=>{
    event.preventDefault();const name=document.getElementById("fullName").value.trim(),email=document.getElementById("signupEmail").value.trim(),password=document.getElementById("signupPassword").value,confirm=document.getElementById("confirmPassword").value,button=document.getElementById("signupButton");
    if(password.length<8){showMessage("Password must contain at least 8 characters.","error");return;}if(password!==confirm){showMessage("Your passwords do not match.","error");return;}
    busy(button,true,"Creating Account...");showMessage("Creating your account...");
    try{const {data,error}=await client.auth.signUp({email,password,options:{data:{full_name:name},emailRedirectTo:"https://sacchiflyier.in/login.html"}});if(error)throw error;if(data.session){showMessage("Your account is ready. Welcome to Sacchi Flyier.","success");window.location.href="account.html";}else{event.target.reset();const confirmation=document.getElementById("emailConfirmationScreen");if(confirmation){document.querySelector(".auth-header")?.setAttribute("hidden","");document.querySelector(".auth-main")?.classList.add("confirmation-mode");document.querySelector(".intro")?.setAttribute("hidden","");document.querySelector(".auth-grid")?.setAttribute("hidden","");document.getElementById("authMessage")?.setAttribute("hidden","");document.querySelector(".auth-footer")?.setAttribute("hidden","");confirmation.hidden=false;}else{showMessage("Email has been sent. Please confirm your email address using the link sent to your inbox before logging in.","success");}}}
    catch(error){showMessage(error.message||"Unable to create your account.","error");}finally{busy(button,false,"Create Account");}
  });
  let pendingLoginChallenge = "";
  const otpForm = document.getElementById("loginOtpForm");
  const loginForm = document.getElementById("loginForm");
  loginForm?.addEventListener("submit",async event=>{
    event.preventDefault();
    const email=document.getElementById("loginEmail").value.trim(),password=document.getElementById("loginPassword").value,button=document.getElementById("loginButton");
    busy(button,true,"Verifying...");
    showMessage("Checking your email and password...");
    try{
      const response=await fetch("https://sacchiflyier-admin.amansransran3.workers.dev/api/customer-login/start",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({email,password})});
      const result=await response.json();
      if(!response.ok)throw new Error(result.error||"Unable to start secure login.");
      pendingLoginChallenge=result.challengeId;
      loginForm.hidden=true;
      if(otpForm)otpForm.hidden=false;
      document.getElementById("loginOtpCode")?.focus();
      showMessage("Your code has been sent to your email address. Please check your inbox and enter the 6-digit code.","success");
    }catch(error){showMessage(error.message||"Login failed. Please try again.","error");}
    finally{busy(button,false,"Log In");}
  });
  otpForm?.addEventListener("submit",async event=>{
    event.preventDefault();
    const code=document.getElementById("loginOtpCode").value.trim(),button=document.getElementById("verifyOtpButton");
    busy(button,true,"Verifying Code...");
    showMessage("Verifying your login code...");
    try{
      const response=await fetch("https://sacchiflyier-admin.amansransran3.workers.dev/api/customer-login/verify",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({challengeId:pendingLoginChallenge,code})});
      const result=await response.json();
      if(!response.ok)throw new Error(result.error||"The login code could not be verified.");
      const {error}=await client.auth.setSession({access_token:result.session.access_token,refresh_token:result.session.refresh_token});
      if(error)throw error;
      showMessage("Email verified. Welcome back to Sacchi Flyier.","success");
      window.location.replace("account.html");
    }catch(error){showMessage(error.message||"Verification failed. Please try again.","error");}
    finally{busy(button,false,"Verify & Log In");}
  });
  document.getElementById("resendLoginOtp")?.addEventListener("click",async()=>{
    const button=document.getElementById("resendLoginOtp");
    busy(button,true,"Sending...");
    try{
      const response=await fetch("https://sacchiflyier-admin.amansransran3.workers.dev/api/customer-login/resend",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({challengeId:pendingLoginChallenge})});
      const result=await response.json();
      if(!response.ok)throw new Error(result.error||"Unable to resend your code.");
      showMessage(result.message||"A new code has been sent.","success");
    }catch(error){showMessage(error.message||"Unable to resend your code.","error");}
    finally{busy(button,false,"Resend Code");}
  });
  document.getElementById("backToLogin")?.addEventListener("click",()=>{
    pendingLoginChallenge="";
    if(otpForm)otpForm.hidden=true;
    if(loginForm)loginForm.hidden=false;
    document.getElementById("loginOtpCode").value="";
    showMessage("Enter your email and password to start again.");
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