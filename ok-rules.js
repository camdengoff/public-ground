/* Oklahoma licensing and access rules.
   Fees copied from ODWC "License Options & Fees" (wildlifedepartment.com/licensing/regs/license-fees),
   checked 2026-12-03. Rules change every year: always confirm with ODWC before you go. */
window.OK_RULES = (function () {
  const CHECKED = "Dec 3, 2026";
  const LINKS = {
    fees: "https://www.wildlifedepartment.com/licensing/regs/license-fees",
    buy: "https://www.gooutdoorsoklahoma.com/",
    wmaRegs: "https://www.wildlifedepartment.com/hunting/regs/public-hunting-areas-special-regulations",
    olapRegs: "https://wildlifedepartment.com/hunting/regs/oklahoma-land-access-program-olap-regulations",
    olap: "https://wildlifedepartment.com/lands-and-minerals/olap",
    olapMap: "https://wildlifedepartment.com/lands-and-minerals/olap/maps",
    checkin: "https://license.gooutdoorsoklahoma.com/Event/WMASignIn.aspx",
    seasons: "https://www.wildlifedepartment.com/hunting/regs",
    fishing: "https://www.wildlifedepartment.com/fishing/regs",
    refuges: "https://www.fws.gov/our-facilities?state=Oklahoma",
    usfs: "https://www.fs.usda.gov/ouachita",
    usace: "https://www.swt.usace.army.mil/Locations/Tulsa-District-Lakes/",
    clo: "https://clo.ok.gov/",
  };

  // Fees: [name, resident, nonresident, note]
  const FEES = [
    ["Annual hunting (18+)", 36, 209, "365 days"],
    ["Annual fishing (18+)", 31, 81, "365 days"],
    ["Annual combo hunting + fishing", 53, null, "Residents only"],
    ["1-day fishing", 11, 26, "Expires midnight"],
    ["Nonresident 5-day hunting", null, 75, "Not valid for big game, waterfowl, turkey or quail"],
    ["Youth annual super hunting (17 and under)", 26, 151, "Deer, turkey, waterfowl, elk, bear, antelope, furbearers"],
    ["Deer archery / muzzleloader / gun (each)", 36, 501, "Add-on to a base license"],
    ["Turkey (spring or fall)", 20, 40, "Add-on"],
    ["Elk or antelope (each)", 51, 506, "Add-on"],
    ["Bear (archery or muzzleloader)", 101, 506, "Add-on"],
    ["Wildlife Conservation Passport, annual", 46, 239, "Entering Department-owned land, unless exempt"],
    ["Wildlife Conservation Passport, 3-day", 26, 51, ""],
    ["Land Access Permit", 100, 200, "OLAP walk-in areas and certain ODWC properties"],
    ["Nonresident game bird permit", null, 100, "Hunting game birds on any WMA"],
    ["Oklahoma waterfowl stamp", 21, 31, "July 1 to June 30"],
    ["Federal duck stamp (16+)", 29, 29, "July 1 to June 30"],
    ["HIP permit", 0, 0, "Free online, migratory birds"],
  ];

  const ACCESS = {
    OA: { label: "Open access", cls: "ok", text: "Open to the public without a special permit (licenses and area rules still apply)." },
    RA: { label: "Restricted access", cls: "warn", text: "Public use is limited: permits, seasons, sign-in or closed zones apply." },
    XA: { label: "Closed to public", cls: "bad", text: "Not open to public entry." },
    UK: { label: "Access unknown", cls: "warn", text: "The national database doesn't know if this land is open. Check with the manager." },
  };

  const MANAGERS = {
    BLM: "Bureau of Land Management", USFS: "U.S. Forest Service", FWS: "U.S. Fish & Wildlife Service",
    NPS: "National Park Service", USACE: "U.S. Army Corps of Engineers", DOD: "Department of Defense",
    BOR: "Bureau of Reclamation", NRCS: "Natural Resources Conservation Service", TVA: "Tennessee Valley Authority",
    OTHF: "Other federal agency", ARS: "Agricultural Research Service", DOE: "Department of Energy",
    SFW: "State fish & wildlife agency", SPR: "State parks", SDOF: "State forestry", SLB: "State land board",
    SDC: "State conservation agency", SDNR: "State natural resources", SDOL: "State land agency", OTHS: "Other state agency",
    CITY: "City", CNTY: "County", RPD: "Regional or special district", NGO: "Non-profit", PVT: "Private",
    TRIB: "Tribal", JNT: "Joint", UNK: "Unknown", UNKL: "Unknown local government",
  };

  const usd = (n) => (n === null ? "n/a" : n === 0 ? "Free" : "$" + n);

  function baseLicense(activity) {
    return activity === "fish"
      ? { level: "must", text: `Oklahoma fishing license if you're 18 or older`, price: "Resident $31 / nonresident $81 a year" }
      : { level: "must", text: `Oklahoma hunting license if you're 18 or older, plus any add-on (deer, turkey, waterfowl stamps)`, price: "Resident $36 / nonresident $209 a year" };
  }

  // Build the list of requirements for what was found under a tap.
  // ctx: { wma, olap, padus: [features], water }
  function requirementsFor(ctx) {
    const out = [];
    const links = [];
    const add = (level, text, price) => out.push({ level, text, price });

    if (ctx.olap) {
      const a = ctx.olap;
      add("must", "Land Access Permit: required on every OLAP property for residents 18 to 63 and all nonresidents", "Resident $100 / nonresident $200");
      if (/Hunting/i.test(a.WIACAT)) {
        const l = baseLicense("hunt"); add(l.level, l.text, l.price);
        add("info", "Walk-in hunting areas are archery and shotgun only");
      }
      if (/Fishing|Stream/i.test(a.WIACAT)) { const l = baseLicense("fish"); add(l.level, l.text, l.price); }
      if (/Limited/i.test(a.WIACAT)) { add("must", "Limited Access area: check in online before you go"); links.push(["Check in", LINKS.checkin]); }
      if (a.WIASeason && a.WIASeason.trim()) add("info", "Open dates: " + a.WIASeason.trim());
      if (a.NumHuntersAllowed) add("info", `Hunter limit: ${a.NumHuntersAllowed} at a time`);
      add("note", "Closures are posted by 6 pm the day before in ODWC's OLAP map. Check it the night before.");
      links.push(["OLAP rules", LINKS.olapRegs], ["ODWC live OLAP map", LINKS.olapMap]);
    }

    if (ctx.wma) {
      const w = ctx.wma; const own = (w.OWNERSHIP || "").trim();
      add("must", "Hunting license, fishing license, or Wildlife Conservation Passport for anyone 18+ entering Department-owned land (a license generally covers you; check exemptions)", "Passport: $46 res / $239 nonres a year, or $26 / $51 for 3 days");
      if (w.WMATYPE === "WMA" || w.WMATYPE === "WMU" || w.WMATYPE === "PHA") {
        add("must", "Nonresidents hunting game birds on any WMA also need a game bird permit", "$100");
        add("info", "Every WMA has its own seasons, method limits and sign-in rules. Read this area's page in the public hunting area regulations.");
        add("note", "Some ODWC-managed properties also require the Land Access Permit ($100 / $200).");
      }
      if (w.WMATYPE === "PFA" || w.WMATYPE === "PFHA") add("info", "Public fishing area: fishing license rules apply; hunting only where posted.");
      if (/COE|USACE|Corp/i.test(own)) add("note", "Land is owned by the Army Corps of Engineers and managed by ODWC for wildlife. Corps lake rules also apply.");
      if (/Weyerhaeuser|Herron/i.test(own)) add("note", `Privately owned (${own}) and leased to ODWC for public hunting. Stay inside the WMA boundary.`);
      links.push(["WMA regulations", LINKS.wmaRegs], ["Sign-in (where required)", LINKS.checkin]);
    }

    const fee = (ctx.padus || [])[0];
    if (fee && !ctx.wma && !ctx.olap) {
      const m = fee.Mang_Name;
      if (m === "FWS") { add("must", "National wildlife refuge: hunting and fishing only where and when the refuge allows, often with a refuge permit"); links.push(["Find the refuge's page", LINKS.refuges]); }
      else if (m === "USFS") { add("info", "National forest or grassland: generally open to hunting and fishing under state rules"); const l = baseLicense("hunt"); add(l.level, l.text, l.price); links.push(["Ouachita National Forest", LINKS.usfs]); }
      else if (m === "USACE") { add("info", "Corps of Engineers lake land: hunting allowed in many areas, but not in parks, campgrounds or posted safety zones"); const l = baseLicense("hunt"); add(l.level, l.text, l.price); links.push(["Tulsa District lakes", LINKS.usace]); }
      else if (m === "NPS") add("must", "National Park Service land: hunting is not allowed unless the park's rules say so. Fishing needs a state license.");
      else if (m === "DOD") add("must", "Military land: entry needs the installation's own permit and check-in. Do not enter without it.");
      else if (m === "SLB") { add("must", "State school trust land (Commissioners of the Land Office). It's leased, and is not open to public hunting or entry without the lessee's permission."); links.push(["Commissioners of the Land Office", LINKS.clo]); }
      else if (m === "SPR") add("info", "State park: hunting is generally not allowed. Fishing with a state license.");
      else if (m === "TRIB") add("must", "Tribal land: tribal rules and permits apply. Contact the tribe before entering.");
      else if (m === "PVT" || m === "NGO") add("must", "Privately owned conservation land. Get the owner's permission before entering.");
      else if (m === "CITY" || m === "CNTY") add("info", "Local government land: city or county rules apply; hunting is usually not allowed.");
      else { const l = baseLicense("hunt"); add("info", "Public land. Check the managing agency's rules before you hunt or fish."); add(l.level, l.text, l.price); }
    }

    if (!fee && !ctx.wma && !ctx.olap) {
      add("must", "Probably private land. Oklahoma law requires the landowner's permission to hunt, fish or trap here.");
      add("note", "The free public data doesn't show who owns this parcel. Use the county assessor's map to look up the owner.");
    }

    if (ctx.water) {
      add("note", "On Oklahoma streams the bed and banks usually belong to the adjacent landowner. Wading or bank fishing through private land needs permission unless it's a public or OLAP access.");
    }

    links.push(["Seasons & bag limits", LINKS.seasons], ["Buy a license", LINKS.buy]);
    return { items: out, links };
  }

  return { CHECKED, LINKS, FEES, ACCESS, MANAGERS, usd, requirementsFor };
})();
