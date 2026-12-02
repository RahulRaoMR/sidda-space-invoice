import type { Suggestion } from "./model";

// Starting rates transcribed from the supplied renovation proposals, excluding GST.
// Review dimensions, specifications, scope, and rates for each new quotation.
const lines = (...entries: string[]) => entries.join("\n");

const wetCabinetAccessories = lines(
  "Aluminium cover for sink bottom, dustbin compartment and washing area",
  "Stainless steel soft-close hinges and channels for wet areas",
  "White metal handles in matching colour",
  "Tandem boxes with plate holder, cutlery tray and storage-cup tray",
);
const wetCabinetSpecifications = lines(
  "Plywood: Wellply / Century / Magnus BWP 710 grade, with 20-year warranty",
  "Hardware: Hafele / Ebco / ENOX; stainless steel hinges for the under-sink cabinet",
  "Inside laminate: 0.7 mm Airolam / Virgo",
  "Outer laminate: 0.8–1 mm Airolam / Century / Virgo, colour to match existing finish",
  "Manufacture: factory-made and assembled at site",
);
const dryCabinetSpecifications = lines(
  "Commercial MR plywood: Wellply, with 15-year warranty",
  "Hardware: Hafele / Ebco / ENOX",
  "Inside laminate: 0.7 mm Airolam / Virgo",
  "Outer laminate: 0.8–1 mm Airolam / Century / Virgo, colour to match existing finish",
  "Manufacture: factory-made and assembled at site",
);
const stoneAdhesives = "Adhesive: Fevicol / Bondite and Fevicol nail-free silicone";

export const catalog: Suggestion[] = [
  {
    description: "Supply and installation of wet-area bottom cabinet, BWP 710 plywood, laminate finish and soft-close hardware; 2 ft depth",
    section: "Cabinetry", unit: "SFT", rate: 2250,
    accessories: wetCabinetAccessories,
    specifications: wetCabinetSpecifications,
  },
  {
    description: "Supply and installation of wet-area bottom cabinet, BWP 710 plywood, laminate finish and soft-close hardware; 2 ft 2 in depth",
    section: "Cabinetry", unit: "SFT", rate: 2450,
    accessories: wetCabinetAccessories,
    specifications: wetCabinetSpecifications,
  },
  {
    description: "Supply and installation of overhead loft, MR plywood, laminate finish and soft-close hinges",
    section: "Cabinetry", unit: "SFT", rate: 1250,
    accessories: lines(
      "GI soft-close hinges with removable centre partition",
      "White metal handles in matching colour or finger groove for door opening",
    ),
    specifications: dryCabinetSpecifications,
  },
  {
    description: "Supply and installation of side pillar cover storage with shelves, MR plywood and laminate finish",
    section: "Cabinetry", unit: "SFT", rate: 1400,
    accessories: lines(
      "GI soft-close hinges",
      "White metal handles in matching colour or finger groove for door opening",
    ),
    specifications: dryCabinetSpecifications,
  },
  {
    description: "Supply and installation of pantry glasses and jugs storage unit with pull-outs, BWP 710 plywood and laminate finish",
    section: "Cabinetry", unit: "Lum", rate: 25000,
    accessories: lines(
      "Stainless steel soft-close hinges and channels for wet areas",
      "White metal handles in matching colour",
    ),
    specifications: lines(
      "Plywood: Wellply / Century / Magnus BWP 710 grade, with 20-year warranty",
      "Hardware: Hafele / Ebco / ENOX; stainless steel hinges, drawer channels and tandem box",
      "Inside laminate: 0.7 mm Airolam / Virgo",
      "Outer laminate: 0.8–1 mm Airolam / Century / Virgo, colour to match existing finish",
      "Manufacture: factory-made and assembled at site",
    ),
  },
  {
    description: "Supply and installation of lacquered glass wall panelling between top and bottom cabinets, with plywood backing",
    section: "Wall finishes", unit: "SFT", rate: 475,
    accessories: lines(
      "4 mm lacquered glass with plywood backing",
      "Holes and fixtures for mounting accessories",
    ),
    specifications: lines(
      "Backing: 12 mm Wellply commercial MR plywood, with 15-year warranty",
      "Glass: Saint-Gobain, 4 mm / 5 mm thickness",
      "Electrical conduit grooves cut in the backing plywood",
    ),
  },
  {
    description: "Supply and installation of 4 mm ACP wall panelling for pillar partition and border",
    section: "Wall finishes", unit: "SFT", rate: 380,
    specifications: lines(
      "4 mm ACP: Eurobond / Alux or equivalent brand in matching colour",
      "Adhesive: Fevicol / Araldite and Fevicol nail-free silicone",
    ),
  },
  {
    description: "Supply and installation of granite countertop",
    section: "Countertops", unit: "SFT", rate: 950,
    // References label these items granite but specify quartz; omit the conflicting material claim.
    specifications: stoneAdhesives,
  },
  {
    description: "Supply and installation of granite countertop edge lipping",
    section: "Countertops", unit: "RFT", rate: 350,
    specifications: stoneAdhesives,
  },
  {
    description: "Supply and installation of granite countertop skirting",
    section: "Countertops", unit: "RFT", rate: 650,
    specifications: stoneAdhesives,
  },
  {
    description: "Supply and installation of quartz bottom skirting",
    section: "Countertops", unit: "SFT", rate: 600,
    specifications: lines("Quartz: 18–20 mm AGL / Kalinga / Casamar", stoneAdhesives),
  },
  {
    description: "Supply and installation of quartz water dispenser unit",
    section: "Countertops", unit: "Lum", rate: 21000,
    specifications: "Quartz: AGL / Kalinga, 15 mm thickness",
  },
  {
    description: "Supply of single-bowl quartz sink with drainboard and accessories; installation excluded",
    section: "Pantry fittings", unit: "Nos", rate: 15000,
    accessories: lines(
      "Waste coupling / waste strainer: stainless steel basket-type waste fitting",
      "Waste pipe / bottle trap: connection from sink waste to drainage",
      "Sink clips / mounting brackets for fixing below or above the countertop",
      "Removable drain basket / strainer basket",
      "Sink grid / bottom rack: protective stainless steel rack",
      "Silicone sealant / sealing gasket for waterproof sealing",
      "Flexible connection hoses for faucet water connections",
      "Optional dishwashing basket / utility tray, depending on the sink model",
      "Single bowl with drainboard, suitable for corporate cafeteria use",
    ),
    specifications: lines(
      "Quartz sink: Futura / Carysil / Hafele / Franke, with drainboard",
      "Tap: Jaquar / Hindware / Cera, CP brass swivel spout",
      "Waste coupling: SS 304 heavy-duty strainer type",
      "Drain fittings: Astral / Supreme bottle trap and plumbing fittings",
      "Flexible hose: stainless steel braided, heavy-duty commercial grade",
      "Sealant: Dow / Sika sanitary waterproof silicone",
      "Installation excluded",
    ),
  },
  {
    description: "Supply and installation of tandem drawer box with full-extension soft-close runners",
    section: "Pantry fittings", unit: "Nos", rate: 15000,
    accessories: lines(
      "Concealed full-extension soft-close drawer runners",
      "Front connectors and locking clips for securing the drawer front",
      "Adjustment fittings for alignment of the drawer front",
    ),
    specifications: lines(
      "Heavy-duty metal-sided drawer system with smooth sliding mechanism",
      "Full-extension soft-close runners with 20–30 kg load capacity",
      "Silver-grey finish; drawer depth and height as per approved design",
    ),
  },
  {
    description: "Supply of deck-mounted pantry sink tap with swivel spout and connection accessories; installation excluded",
    section: "Pantry fittings", unit: "Nos", rate: 8000,
    accessories: lines(
      "Stainless steel braided flexible inlet hoses",
      "Angle valve: CP brass heavy-duty water control valve",
      "Mounting kit: nut, washer and fixing accessories",
      "Removable water-saving aerator",
      "Rubber sealing gasket for leak-proof fixing",
      "Swivel spout suitable for commercial pantry sink use",
      "CP brass extension nipple, if required at site",
    ),
    specifications: lines(
      "Tap: Jaquar / Grohe / Kohler / Hindware",
      "Material: CP brass body, heavy-duty commercial grade",
      "Type: deck-mounted swivel-spout pantry sink tap",
      "Ceramic cartridge for smooth operation",
      "Standard flexible hose inlet connection",
      "Installation excluded",
    ),
  },
  {
    description: "Supply of automatic touch-free tissue dispenser with mounting accessories",
    section: "Pantry fittings", unit: "Nos", rate: 17000,
    dimensions: "280 mm (L) × 220 mm (W) × 365 mm (H)",
    accessories: lines(
      "Wall-mounting bracket with fasteners",
      "Power adapter: AC 220–240 V connection",
      "Battery provision: four D-size alkaline batteries",
      "Paper-roll holder suitable for a 200 mm paper roll",
      "Automatic touch-free dispensing sensor",
      "Fixing hardware: screws, plugs and installation accessories",
    ),
    specifications: lines(
      "Brand: Euronics or equivalent approved commercial make",
      "Stainless steel body, moisture-resistant commercial grade",
      "Touch-free automatic sensor operation",
      "One-year manufacturer warranty",
    ),
  },
  {
    description: "Supply of automatic wall-mounted liquid soap dispenser, stainless steel body, 800–1200 ml capacity",
    section: "Pantry fittings", unit: "Nos", rate: 8000,
    dimensions: "140 mm (L) × 110 mm (W) × 260 mm (H)",
    accessories: lines(
      "Wall-mounting bracket with fasteners",
      "Touch-free automatic dispensing sensor",
      "Refillable liquid soap reservoir",
      "Automatic metered dispensing pump",
      "Fixing hardware: screws, plugs and installation accessories",
    ),
    specifications: lines(
      "Brand: Euronics / Dolphy or equivalent approved make",
      "Automatic wall-mounted liquid soap dispenser",
      "Capacity: 800–1200 ml refillable tank",
      "Controlled dosage to reduce soap wastage",
      "Material: SS 304, corrosion-resistant commercial grade",
      "Finish: brushed / satin stainless steel",
    ),
  },
  {
    description: "Supply of automatic wall-mounted hand dryer, stainless steel body and high-speed commercial motor",
    section: "Pantry fittings", unit: "Nos", rate: 21000,
  },
  {
    description: "Supply and installation of custom stainless steel tabletop funnel and lid for waste basket",
    section: "Pantry fittings", unit: "Nos", rate: 6000,
    accessories: lines("Stainless steel top lid with handle", "Rubber washer for base, if required"),
    specifications: lines(
      "Brand: SSP, custom made to order; sample not available",
      "Material: SS 304 stainless steel body",
      "Conical sheet with a single TIG-welded seam as per design",
    ),
  },
  {
    description: "Supply and installation of used-plate tray holder with GN pan or stainless steel tray",
    section: "Pantry fittings", unit: "Nos", rate: 6500,
    // Source layer thicknesses conflict with its stated total thickness, so none is prefilled.
    accessories: lines(
      "Acrylic and polycarbonate sandwich",
      "GN pan / stainless steel tray suitable for organising plates",
    ),
    specifications: lines(
      "Brand: SSP, custom made to order; sample not available",
      "Material: SS 304 stainless steel body / GN pan",
      "Tray with 10 mm corner legs",
    ),
  },
  {
    description: "Supply and installation of fly catcher with mounting bracket and removable collection tray",
    section: "Pantry fittings", unit: "Nos", rate: 5000,
    dimensions: "Approximately 18 in (L) × 12 in (W) × 4 in (D)",
    accessories: lines(
      "Wall-mounting bracket with fasteners",
      "UV lamp / LED tube: insect-attracting light source",
      "Removable collection tray for easy cleaning",
      "Safety grille: protective outer grille / cover",
    ),
    specifications: lines(
      "Brand: Rentokil PCI / Chronovex / LaviPro or equivalent approved make",
      "Coverage: suitable for pantry / cafeteria area",
      "Power: 220–240 V AC, low power consumption",
      "Corrosion-resistant, easy-clean finish",
    ),
  },
  {
    description: "Stainless steel sheet cover for all shelves in pantry glass storage cabinet",
    section: "Pantry fittings", unit: "Lum", rate: 8340,
  },
  {
    description: "GN pan tray for keeping glasses",
    section: "Pantry fittings", unit: "Lum", rate: 2860,
  },
  {
    description: "Electrical and lighting works, including copper wiring, conduits, modular sockets, earthing, termination and testing",
    section: "Electrical", unit: "Lum", rate: 60000,
    specifications: lines(
      "Wiring: FRLS copper wire, Finolex / Polycab / RR Kabel",
      "Cable size: 1.5 sq. mm copper wire for light-duty points",
      "Conduit: ISI-approved PVC conduit, concealed or surface type",
      "Sockets: GM 6 A / 16 A modular sockets, black or white finish",
      "MCB: suitable rating protection from distribution board",
      "Earthing: earth connection to all electrical points",
      "Installation: complete wiring, termination and testing at site",
    ),
  },
  {
    description: "Plumbing connections for sink and wash basin, including supply and drain lines, fittings, sealing and leakage testing",
    section: "Plumbing", unit: "Lum", rate: 40000,
    specifications: lines(
      "Pipes and fittings: Astral / Supreme / Ashirvad or equivalent approved make",
      "Drain line: PVC waste pipe connection to nearest drain point",
      "Pipe size: as required for the fixture and flow requirement",
      "Chasing: wall / floor chasing and drilling as required at site",
      "Sealing: waterproof sealing around plumbing penetrations",
      "Testing: pressure test, leakage check and drainage-flow test",
      "Installation: complete connection, fixing and commissioning at site",
    ),
  },
  {
    description: "Acrylic or vinyl pantry graphics as per approved design and layout",
    section: "Site services", unit: "Lum", rate: 3000,
  },
  {
    description: "Transportation and delivery, including material lifting, loading and unloading",
    section: "Site services", unit: "Lum", rate: 24500,
  },
  {
    description: "Demolition and waste disposal, including dismantling and debris shifting outside site",
    section: "Site services", unit: "Lum", rate: 28500,
  },
  {
    description: "Final cleaning and handover of pantry, cabinets, counters, glass and floor, including protective film and debris removal",
    section: "Site services", unit: "Lum", rate: 6800,
  },
];
