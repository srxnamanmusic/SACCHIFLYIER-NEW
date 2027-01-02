/* SACCHI FLYIER — SHARED CART + CURRENCY
   USD is the internal calculation currency.
   Exchange rates are reference rates, refreshed automatically when stale.
*/
(() => {
  "use strict";
  const CART_KEY="sacchiFlyierCart", BUY_NOW_KEY="sacchiFlyierBuyNow";
  const COUNTRY_KEY="sacchiFlyierCountry";
  const FX_KEY="sacchiFlyierFxCache", COUNTRY_CACHE_KEY="sacchiFlyierCountryCache";
  const DEFAULT_COUNTRY="US";
  const BLOCKED_DESTINATIONS=new Set(["IR","IL","AF","BF","CM","CF","TD","CD","ET","HT","LB","ML","MM","NE","NG","PK","SO","SS","SD","UA","YE"]);
  let countries={}, rates={}, fxDate="", countriesPromise=null, ratesPromise=null;

  function read(key,fallback){try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}}
  function write(key,value){try{localStorage.setItem(key,JSON.stringify(value))}catch{}}
  function getCart(){const x=read(CART_KEY,[]);return Array.isArray(x)?x:[]}
  function saveCart(items){
    if(!Array.isArray(items)) throw new Error("Invalid cart data.");
    const serialized=JSON.stringify(items);
    try{
      localStorage.setItem(CART_KEY,serialized);
      if(localStorage.getItem(CART_KEY)!==serialized) throw new Error("Cart could not be verified.");
    }catch(error){
      throw new Error("Your cart could not be saved in this browser. Please enable site storage, allow cookies, and try again.");
    }
    window.dispatchEvent(new CustomEvent("sacchi:cart-updated",{detail:{cart:items}}));
    return items;
  }
  function getCountry(){const code=localStorage.getItem(COUNTRY_KEY)||DEFAULT_COUNTRY;return code==="IN"||BLOCKED_DESTINATIONS.has(code)||!countries[code]&&Object.keys(countries).length?DEFAULT_COUNTRY:code}
  function setCountry(code){
    code=String(code||"").toUpperCase();
    if(code==="IN"||BLOCKED_DESTINATIONS.has(code)||(Object.keys(countries).length&&!countries[code])) throw new Error("Delivery to this country is not available.");
    localStorage.setItem(COUNTRY_KEY,code);
    window.dispatchEvent(new CustomEvent("sacchi:country-updated",{detail:{country:code,currency:getCurrency()}}));
    return countries[code]||null;
  }
  function getCurrency(){return countries[getCountry()]?.currency||"USD"}
  // Built-in ISO 3166-1 country/territory directory with ISO 4217 currencies.
  // This list is local, so the destination selector does not depend on a country API.
  const BUILTIN_CURRENCY_GROUPS={"AWG":["AW"],"AFN":["AF"],"AOA":["AO"],"XCD":["AG","DM","GD","KN","LC","MS","VC"],"EUR":["AD","TF","AT","BE","BL","CY","DE","ES","EE","FI","FR","GP","GR","GF","HR","IE","IT","LI","LT","LU","LV","MF","MC","MT","ME","MQ","YT","NL","PT","RE","SM","PM","SK","SI","VA"],"ALL":["AL"],"AED":["AE"],"ARS":["AR"],"AMD":["AM"],"USD":["EC","FM","GU","MH","MP","PW","PR","SV","TC","TL","UM","US","VG","VI","ZW"],"AUD":["AU","CC","CX","HM","KI","NF","NR","TV"],"AZN":["AZ"],"BIF":["BI"],"XOF":["BJ","BF","CI","GW","ML","NE","SN","TG"],"BDT":["BD"],"BGN":["BG"],"BHD":["BH"],"BSD":["BS"],"BAM":["BA"],"BYN":["BY"],"BZD":["BZ"],"BMD":["BM"],"BOB":["BO"],"BRL":["BR"],"BBD":["BB"],"BND":["BN"],"BTN":["BT"],"NOK":["NO","SJ"],"BWP":["BW"],"XAF":["CF","CM","CG","GA","GQ","TD"],"CAD":["CA"],"CHF":["CH"],"CLP":["CL"],"CNY":["CN"],"CDF":["CD"],"NZD":["CK","NU","NZ","PN","TK"],"COP":["CO"],"KMF":["KM"],"CVE":["CV"],"CRC":["CR"],"CUP":[],"XCG":["CW","SX"],"KYD":["KY"],"CZK":["CZ"],"DJF":["DJ"],"DKK":["DK","FO","GL"],"DOP":["DO"],"DZD":["DZ"],"EGP":["EG"],"ERN":["ER"],"MAD":["EH","MA"],"ETB":["ET"],"FJD":["FJ"],"FKP":["FK"],"GBP":["GB","GG","IM","JE","GS"],"GEL":["GE"],"GHS":["GH"],"GIP":["GI"],"GNF":["GN"],"GMD":["GM"],"GTQ":["GT"],"GYD":["GY"],"HKD":["HK"],"HNL":["HN"],"HTG":["HT"],"HUF":["HU"],"IDR":["ID"],"IRR":["IR"],"IQD":["IQ"],"ISK":["IS"],"ILS":["IL","PS"],"JMD":["JM"],"JOD":["JO"],"JPY":["JP"],"KZT":["KZ"],"KES":["KE"],"KGS":["KG"],"KHR":["KH"],"KRW":["KR"],"KWD":["KW"],"LAK":["LA"],"LBP":["LB"],"LRD":["LR"],"LYD":["LY"],"LSL":["LS"],"LKR":["LK"],"ZAR":["NA","ZA"],"MOP":["MO"],"MDL":["MD"],"MGA":["MG"],"MVR":["MV"],"MXN":["MX"],"MKD":["MK"],"MMK":["MM"],"MNT":["MN"],"MZN":["MZ"],"MRU":["MR"],"MUR":["MU"],"MWK":["MW"],"MYR":["MY"],"XPF":["NC","PF","WF"],"NGN":["NG"],"NIO":["NI"],"NPR":["NP"],"OMR":["OM"],"PKR":["PK"],"PAB":["PA"],"PEN":["PE"],"PHP":["PH"],"PGK":["PG"],"PLN":["PL"],"KPW":["KP"],"PYG":["PY"],"QAR":["QA"],"RON":["RO"],"RUB":["RU"],"RWF":["RW"],"SAR":["SA"],"SDG":["SD"],"SGD":["SG"],"SHP":["SH"],"SBD":["SB"],"SLE":["SL"],"SOS":["SO"],"RSD":["RS"],"SSP":["SS"],"STN":["ST"],"SRD":["SR"],"SEK":[],"SZL":["SZ"],"SCR":["SC"],"SYP":["SY"],"THB":["TH"],"TJS":["TJ"],"TMT":["TM"],"TOP":["TO"],"TTD":["TT"],"TND":["TN"],"TRY":["TR"],"TWD":["TW"],"TZS":["TZ"],"UGX":["UG"],"UAH":["UA"],"UYU":["UY"],"UZS":["UZ"],"VES":["VE"],"VND":["VN"],"VUV":["VU"],"WST":["WS"],"YER":["YE"],"ZMW":["ZM"]};
  const REGION_NAMES=typeof Intl!=="undefined"&&typeof Intl.DisplayNames==="function"?new Intl.DisplayNames(["en"],{type:"region"}):{of:code=>code};
  function buildBuiltinCountries(){
    const next={};
    Object.entries(BUILTIN_CURRENCY_GROUPS).forEach(([currency,codes])=>{
      codes.forEach(code=>{
        if(code==="IN"||BLOCKED_DESTINATIONS.has(code))return;
        let name=code;
        try{name=REGION_NAMES.of(code)||code}catch(error){name=code}
        next[code]={name,currency};
      });
    });
    return next;
  }
  async function loadCountries(){
    countries=buildBuiltinCountries();
    write(COUNTRY_CACHE_KEY,{savedAt:Date.now(),data:countries});
    return countries;
  }
  async function loadRates(force=false){
    if(ratesPromise&&!force)return ratesPromise;
    ratesPromise=(async()=>{
      const cached=read(FX_KEY,null);
      if(!force&&cached&&Date.now()-cached.savedAt<6*36e5){rates=cached.rates;fxDate=cached.date;return rates}
      try{
        const res=await fetch("https://api.frankfurter.dev/v2/rates?base=USD");
        if(!res.ok)throw Error("Exchange rates unavailable");
        const rows=await res.json(), next={USD:1};
        rows.forEach(row=>{if(row.quote&&Number(row.rate)>0)next[row.quote]=Number(row.rate)});
        rates=next;fxDate=rows[0]?.date||new Date().toISOString().slice(0,10);
        write(FX_KEY,{savedAt:Date.now(),date:fxDate,rates});return rates;
      }catch(error){
        if(cached?.rates){rates=cached.rates;fxDate=cached.date;return rates}
        rates={USD:1};fxDate="";return rates;
      }
    })();
    return ratesPromise;
  }
  async function refreshCurrencyData(){await Promise.all([loadCountries(),loadRates()]);return {countries,rates,date:fxDate}}
  function currencyForCountryName(name){
    const normalized=String(name||"").trim().toLowerCase();
    const match=Object.values(countries).find(c=>c.name.toLowerCase()===normalized);
    return match?.currency||null;
  }
  function convertUSD(amount,currency){
    const value=Number(amount), code=String(currency||"").toUpperCase();
    if(!Number.isFinite(value)||!rates[code])return null;
    return value*rates[code];
  }
  function formatMoney(amount,currency){
    if(amount===null||amount===undefined||!Number.isFinite(Number(amount)))return "Price unavailable";
    try{return new Intl.NumberFormat(undefined,{style:"currency",currency:currency||"USD"}).format(Number(amount))}
    catch{return Number(amount).toFixed(2)+" "+currency}
  }
  function normalizeProduct(p){
    if(!p||!p.id||!p.name)throw Error("Product information is incomplete.");
    const price=Number(p.unitPriceUSD);
    if(!Number.isFinite(price)||price<0)throw Error("Invalid product price.");
    return {...p,id:String(p.id),name:String(p.name),sku:String(p.sku||""),image:String(p.image||""),unitPriceUSD:price,quantity:Math.min(99,Math.max(1,Math.floor(Number(p.quantity)||1)))};
  }
  function add(p){
    const item=normalizeProduct(p), items=getCart();
    const same=items.find(x=>x.id===item.id&&x.country===item.country&&x.color===item.color&&x.model===item.model);
    if(same)same.quantity=Math.min(99,Number(same.quantity||0)+item.quantity);else items.push(item);
    saveCart(items);localStorage.removeItem(BUY_NOW_KEY);return items;
  }
  function buyNow(p){write(BUY_NOW_KEY,[normalizeProduct(p)]);localStorage.setItem("sacchiFlyierReturnPage",location.pathname);location.href="checkout.html?mode=buy-now"}
  function getBuyNow(){const x=read(BUY_NOW_KEY,[]);return Array.isArray(x)?x:[]}
  function getCheckoutItems(){return new URLSearchParams(location.search).get("mode")==="buy-now"?getBuyNow():getCart()}
  function updateQuantity(id,q){const items=getCart(),item=items.find(x=>x.id===String(id));if(!item)return items;const n=Math.floor(Number(q));if(!Number.isFinite(n)||n<1)return remove(id);item.quantity=Math.min(99,n);return saveCart(items)}
  function remove(id){return saveCart(getCart().filter(x=>x.id!==String(id)))}
  function clearCart(){localStorage.removeItem(CART_KEY);saveCart([])}
  function clearBuyNow(){localStorage.removeItem(BUY_NOW_KEY)}
  function getSubtotalUSD(items=getCart()){return items.reduce((sum,x)=>sum+Number(x.unitPriceUSD||0)*Number(x.quantity||0),0)}
  function getTotalQuantity(items=getCart()){return items.reduce((sum,x)=>sum+Number(x.quantity||0),0)}
  const api={CART_KEY,BUY_NOW_KEY,COUNTRY_KEY,get COUNTRIES(){return countries},get rates(){return rates},get rateDate(){return fxDate},getCart,saveCart,add,buyNow,getBuyNow,getCheckoutItems,updateQuantity,remove,clearCart,clearBuyNow,getCountry,setCountry,getCurrency,getSubtotalUSD,getTotalQuantity,loadCountries,loadRates,refreshCurrencyData,currencyForCountryName,convertUSD,formatMoney,formatUSD:n=>formatMoney(n,"USD")};
  window.SacchiCart=Object.freeze(api);
  refreshCurrencyData();
})();
