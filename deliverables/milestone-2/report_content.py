"""Narrative and demonstration script for the two Milestone 2 documents."""

from xml.sax.saxutils import escape, quoteattr


def pdf_link(url, label):
    return f'<link href={quoteattr(url)} color="#15513E"><u>{escape(label)}</u></link>'


def build_report(b, e, here, evidence_dir, members):
    b.begin("Course project   /   Idea 6", "A culinary institute and its store",
            "Milestone 2 connects the ChefShop Angular storefront and institute workspaces to a Laravel API and a MySQL database.")
    b.title("A meal, a class and a catering event")
    b.p("A visitor can buy a student-made meal and follow links to the tools or spices used to prepare it. A student can also buy a uniform or knife kit and view module fees. Chefs see pay and catering allowances. Accounting uses the same system to record payments, manage departmental budgets and compare product profitability.")
    b.table(["Experience", "Design and interaction"], [
        ("Storefront", "The mobile layout puts the product, price and add-to-bag control together. Cuisine and category filters lead to 12 meals, 12 spices, 12 tools and two student essentials."),
        ("Institute", "Student and chef dashboards focus on each person's own records. Accounting and administrators open monthly screens for Kitchen, Catering and Store."),
        ("Implementation", "Angular loads routes on demand and displays server results. Laravel checks credentials, validates changes and returns JSON. MySQL stores the records shared across browser sessions."),
    ], [.24,.76], size=10)
    b.title("Team and registration")
    b.p("Registered team &nbsp; <b>"+e["team_name"]+"</b> &nbsp;&nbsp; | &nbsp;&nbsp; Idea 6 &nbsp; ChefShop")
    b.table(["Member", "Student ID", "University email"], members, [.33,.19,.48],size=9.7)
    b.box("Full-stack additions", "The in-app catalog assistant, Ask the kitchen, finds items by cuisine and budget. Newsletter opt-in triggers a confirmation email. A guest's server session links the visitor with their saved order.")

    b.begin("Architecture   /   Storage and access", "From the browser to the database",
            "A shopper sees estimated prices in the bag. At checkout Laravel looks up the chosen options and records the final price. This boundary also protects student and payroll records.")
    b.table(["Location", "What it holds", "Why it belongs there"], e["storage_short"], [.20,.35,.45],size=9.6)
    b.title("Authentication and privacy")
    b.p(e["auth_summary"])
    b.p(e["security_summary"])
    b.title("One request through the stack")
    b.trace([
        ("Choose a product.", "The Angular product screen records an option and quantity. Its cart service updates the total shown in the bag."),
        ("Place the order.", "The checkout service sends the chosen lines and fulfillment details. Laravel validates the options and calculates item and delivery totals."),
        ("Open the confirmation.", "An order and its lines share a database transaction. The response identifies the saved order so the customer can review it."),
    ])
    b.box("What a shopper sees", "Success opens the order. Validation leaves the form ready to correct. An expired session prompts a retry. Refreshing reopens the guest's own order.")

    b.begin("Verification   /   Sample runs", "What the running system showed",
            "The two browser captures show the local application using its Laravel API. The checks below identify which parts of the stack were exercised.")
    b.sample(evidence_dir / "order.png", e["order_caption"])
    b.sample(evidence_dir / "finance.png", e["finance_caption"])
    b.title("Tests and corrections")
    b.table(["Check", "Observed result"], e["tests_short"], [.25,.75], size=9.3)
    b.p("<b>Problem and fix.</b> "+e["fix_short"],size=9.8,leading=13.6)
    b.title("Performance case study")
    b.p(e["case_short"],size=9.8,leading=13.6)
    b.p(e["dashboard_status"]+" "+pdf_link(e["hosted_dashboard"]["url"],"Open the LogRocket dashboard")+".",size=9.4,leading=13.3)
    b.p("<b>Companion materials.</b> The evaluation guide traces each workflow to its source and explains how to reproduce this run.",size=9.2,leading=12.8,color="#435C54")
    if b.count != 3:
        raise ValueError("The course report must have exactly three pages")


def build_guide(b,e,here,evidence_dir,members):
    b.begin("Evaluation companion   /   Idea 6", "How ChefShop works",
            "Follow a person, a request and a database record. Each chapter answers what the feature does, why it exists and how to demonstrate or trace it.")
    b.box("A thirty-second introduction", "ChefShop links a student kitchen to a store. Customers discover Egyptian, Greek and Italian meals, students pay module fees, and chefs earn allowances at catering events. The Angular interface changes with each role. Laravel and MySQL decide who can read or change the underlying records.")
    b.title("Find a walkthrough")
    b.index([
        (2,"System blueprint","A click through the stack","architecture"),
        (3,"Data model","Tables, keys and relationships","model"),
        (4,"Identity and access","Cookies, sessions and profile CRUD","identity"),
        (5,"Shop and food motion","Catalog, ingredients, tools and layers","catalog"),
        (6,"Bag, checkout and orders","A price, a request and a confirmation","orders"),
        (7,"Student finance","Invoice, payment and receipt","fees"),
        (8,"Catering and payroll","Approvals, pay and JSON snapshots","payroll"),
        (9,"Budgets and profitability","One ledger and two different measures","budget"),
        (10,"Performance monitoring","Three metrics and a measured case","metrics"),
        (11,"Testing and diagnosis","Evidence, fixes and common failures","quality"),
        (12,"Run and present","Local setup and a two-minute script","demo"),
        (13,"API and storage reference","Actions, owners and retention","reference"),
        (14,"Chat and subscription mail","Follow a question and a confirmation","extras"),
    ])
    b.p("The linked contents and PDF bookmarks let you jump directly to an examiner's question.",size=9.5,leading=14,color="#435C54")

    b.begin("01   /   Architecture", "Follow one request",
            "A route identifies the screen, a service prepares the request, Laravel checks the caller, and MySQL stores the result.",anchor="architecture")
    b.answer("What","The same storefront supports anonymous shopping, student accounts, chef earnings and finance administration.")
    b.answer("Why","The institute needs a single record of each invoice, order and payroll report. Sharing a browser or opening a second tab must not grant another person's permissions.")
    b.answer("How","Trace a checkout or fee payment in both directions. Start from the button, find the Angular service, match its HTTP method and path to a Laravel route, then find the records written by its controller.")
    b.title("Request and response workflow")
    b.flow([("Angular view","Forms and signals"),("Angular service","HTTP request"),("Laravel","Role and rules"),("MySQL","Durable records")])
    b.trace([
        ("Browser", "Angular resolves a hash route such as <b>#/checkout</b>. Signals and reactive forms manage the current screen. The hash stays in the browser."),
        ("HTTP boundary", "The Angular service calls a relative <b>/api/...</b> path. During local development the proxy forwards it to Laravel and keeps cookies on the browser's origin."),
        ("Server", "Laravel's web middleware opens the session. The route and controller enforce credentials, ownership and validation before a protected write."),
        ("Database", "The operation reads or writes related MySQL rows. Related writes such as an order and its lines run together."),
        ("Screen update", "JSON carries the result or an error. Angular updates the view, refreshes the relevant data or displays the validation message."),
    ])
    b.box("How to prove it", "In the browser's Network panel, filter by <b>/api/</b>. Place a test order. Read the method, response status, order ID and total. Refresh the confirmation and identify the request that can retrieve the same order.")
    b.p("<b>Design trade-off.</b> Bootstrap delivers the records relevant to the signed-in role in one response. This keeps a small teaching dataset easy to synchronize after changes. As the ledger grows, server-side pagination and narrower queries would reduce transfer and database work.",size=9.7,leading=13.6)
    b.source(e["architecture_sources"])

    b.begin("02   /   Data model", "Read the database from the screen",
            "A primary key identifies one row. A foreign key connects it to another row. Together they let a screen display details while preserving their relationships.",anchor="model")
    b.answer("What","Laravel migrations define the database structure. Seed data supplies the menu, sample users, November transactions and teaching examples.")
    b.answer("Why","Order lines need a historical selling price, an invoice can have several payments, and the same chef can work at several events. Each relationship has its own representation.")
    b.answer("How","Read the migrations in timestamp order, then compare one sample entity from the seeder with the API response that feeds its screen.")
    b.table(["Relationship", "How to trace it"], [
        ("User to profile or session","users.id identifies a person. The users table stores a unique username and email. sessions keeps the server-side session payload and last activity."),
        ("Product to option to order","products.key groups product_options. order_lines references an order and product, then records the option, quantity and selling price used for that purchase."),
        ("Student to payment","invoices.student_id links the invoice to a user. payments.invoice_id groups installments. Each recorded payment has a distinct receipt ID."),
        ("Chef to event or adjustment","staff links a chef account to base pay. event_allowances joins staff to events and records each amount. adjustments adds month-specific allowances or deductions."),
        ("Accounting records","transactions holds dated departmental movements. product_performance has one quantity and direct cost per product and month. payroll_reports stores a dated JSON snapshot."),
    ],[.29,.71],size=9.8)
    b.box("Reverse-engineer a receipt", "Start with its receipt ID in payments, follow invoice_id to invoices, then follow student_id to users. The app needs the authenticated student's identity before it may return the receipt.")
    b.source("backend/database/migrations/ &nbsp; | &nbsp; backend/database/seeders/")

    b.begin("03   /   Identity and access", "Who may see this record?",
            "Authentication establishes who signed in. Authorization checks which operations and rows belong to that person.",anchor="identity")
    b.answer("What","A visitor can register and shop. A student can read their own invoices. A chef sees their own pay. Accounting handles institute finances. An administrator also controls roles and account access.")
    b.answer("Why","Hiding a navigation link makes a screen easier to use. Every protected API call also needs an independent server check because a browser can request a URL directly.")
    b.answer("How",e["identity_how"])
    b.table(["Profile operation", "Method and action"],e["profile_routes"],[.26,.74],size=9.8)
    b.title("Where sensitive data goes")
    b.p(e["security_summary"])
    b.p(e["identity_deletion"])
    b.box("Role demonstration", "Sign in as a student and open <b>#/fees</b>. The records belong to that student. Try <b>#/payroll</b> and explain the route guard. Then show the server-side role check on a finance endpoint. Repeat with accounting to show the authorized response.")
    b.source(e["identity_sources"])

    b.begin("04   /   Storefront", "From a meal to its ingredients",
            "A product is both something to buy and a way to discover the tools and seasonings used in the teaching kitchen.",anchor="catalog")
    b.answer("What","Home, Academy and Shop lead into three regional menus. Meals, spices, kitchen tools and student essentials share one product-detail layout.")
    b.answer("Why","A visitor who wants to recreate taameya can find cumin or a frying pan without knowing the catalog name in advance. A student can use the same bag for a uniform.")
    b.answer("How","Open <b>#/shop</b>, choose Student Meals and Egypt, then open taameya. Check the meal detail, follow a related spice or tool, and use the category link to return to the shop.")
    b.title("What each screen actually does")
    b.table(["Screen", "Follow the data or interaction"],[
        ("Home and Academy","Home offers selected meals, shop categories and the academy. The home hero uses an Alfredo video or a still for reduced motion. Academy introduces the programs and links to student meals."),
        ("Shop","Category, region, search, price limit and sort drive the displayed collection. URL query parameters preserve meaningful filter selections when navigating back to the list."),
        ("Product","The catalog service resolves the selected key, options and related items. A changed option immediately updates the price. Meal pages show allergen information and the ingredient explorer."),
        ("Interactive layers","The detail button opens an iframe on demand. Three.js loads textured relief geometry, positions the pieces, and moves them apart with an eased cycle. The full meal image returns at the closed endpoint."),
    ],[.25,.75],size=10)
    b.box("Explain the visual treatment", "The meal explorer uses image-based textures on relief meshes, camera movement and a transition between the assembled meal and its parts. The Home video and the interactive product explorer use different rendering paths.")
    b.source("chefshop/src/app/store/ &nbsp; | &nbsp; chefshop/src/app/core/catalog.service.ts &nbsp; | &nbsp; chefshop/public/assets/motion/app.js and rig.js")

    b.begin("05   /   Ordering", "Trace an order backwards",
            "Start with the confirmation total, then recover the delivery fee, the quantities and the product options that produced it.",anchor="orders")
    b.answer("What","Guests and signed-in shoppers can create a bag, choose pickup or delivery and receive an order number. Payment options simulate the checkout experience.")
    b.answer("Why","Only the server can accept a sale price. The order needs a durable total even if catalog prices change later. A retry after a delayed response must not create a second charge record.")
    b.answer("How",e["order_how"])
    b.title("One example you can compute aloud")
    b.table(["Step", "Expected amount from the sample catalog"],[
        ("1 large Alfredo","1 x EGP 200 = EGP 200"),
        ("2 black pepper packs of 50 g","2 x EGP 40 = EGP 80"),
        ("Pickup","EGP 200 + EGP 80 + EGP 0 = EGP 280"),
        ("Delivery","EGP 280 + EGP 30 = EGP 310. The checkout requires an address."),
    ],[.43,.57],size=10)
    b.title("What to inspect")
    b.p(e["order_trace"])
    b.box("Question to rehearse", "Why does order_lines carry its own price? It captures the accepted unit price for the selected option. A future catalog price change cannot overwrite the price on the past receipt.")
    b.source(e["order_sources"])

    b.begin("06   /   Student finance", "From invoice to receipt",
            "One module can be paid in installments. An invoice identifies the obligation. Each payment records money received against it.",anchor="fees")
    b.answer("What","Accounting creates module invoices and records payments. Students see their own balances, payment history and receipts.")
    b.answer("Why","A single paid/unpaid flag loses the history of partial payments. Keeping the invoice separate from each payment makes the balance explainable.")
    b.answer("How",e["fees_how"])
    b.title("Reconcile Alex's balance")
    b.trace([
        ("Find the starting invoice.", "Using an unmodified seed, sign in as <b>alex</b>. Find Culinary Foundations II, invoice <b>INV-2026-001</b>. Its face value is EGP 2,400."),
        ("Record one installment.", "Use a disposable local copy for the demonstration. A payment of EGP 400 leaves EGP 2,000 outstanding. The receipt identifies this payment, while the invoice history retains all installments."),
        ("Refresh the page.", "The records are reloaded from the server. An amount greater than the remaining balance must be rejected."),
    ])
    b.box("Status rule", "Balance equals invoiced amount minus the sum of payments. A zero balance is paid. A positive balance with recorded payments is part paid. An unpaid invoice past its due date is overdue.")
    b.p(e["fees_trace"])
    b.source(e["fees_sources"])

    b.begin("07   /   Staff and catering", "Rebuild a chef's monthly pay",
            "An event may be scheduled before its allowance becomes payable. Approval is the point where it starts contributing to payroll.",anchor="payroll")
    b.answer("What","Accounting manages salary schedules and manual adjustments, approves catering events and exports the month's pay as JSON. Each chef sees their own events and earnings.")
    b.answer("Why","The institute needs to distinguish base salary, approved event work and deductions. An exported snapshot preserves the values shown at the time of reporting.")
    b.answer("How","Select November 2026 on Payroll. Use Nadia's row to reconcile base salary against approved event allowances. Check her chef workspace for the same events, then inspect a generated report's stored rows.")
    b.table(["Nadia on the unmodified November seed", "EGP"],[
        ("Base salary","14,400"),
        ("Alumni Dinner and Autumn Reception, approved","800 + 800"),
        ("Winter Showcase, pending","0 included. 1,000 awaits approval."),
        ("Net with no manual adjustments","16,000"),
        ("After approving Winter Showcase, with other values unchanged","17,000"),
    ],[.68,.32],size=10)
    b.p("<b>Calculation.</b> Gross pay equals base salary plus approved event and manual allowances. Net pay equals gross pay minus deductions. The month limits which events and adjustments contribute.")
    b.box("Trace the export", e["payroll_trace"])
    b.source(e["payroll_sources"])

    b.begin("08   /   Department accounting", "Explain a chart from its inputs",
            "A department ledger describes recorded income and expenses. A product contribution screen compares units, standard selling price and direct cost.",anchor="budget")
    b.answer("What","Kitchen, Catering and Store each have dated ledger entries. Accounting can edit a transaction, compare revenue and expenses, or rank selected products by gross profit.")
    b.answer("Why","The most expensive item can contribute less total profit than a frequently sold meal. Sales volume, selling price and ingredient or purchase cost each affect the ranking.")
    b.answer("How","Open <b>#/budgets</b> as accounting. Filter the November seed by department and inspect the income and expense rows. On <b>#/profitability</b>, trace Alfredo's plotted result to a product and its monthly performance record.")
    b.table(["November example from the seed", "Calculation"],[
        ("Kitchen ledger","Income EGP 86,400. Ingredients EGP 35,600 plus overhead EGP 18,000. Ledger balance is EGP 32,800."),
        ("Alfredo product sales","120 units x EGP 160 standard price = EGP 19,200."),
        ("Alfredo direct cost","120 units x EGP 65 per unit = EGP 7,800."),
        ("Gross profit and margin","EGP 19,200 - EGP 7,800 = EGP 11,400. Margin is 11,400 / 19,200 x 100 = 59.4%, rounded to one decimal."),
    ],[.36,.64],size=10)
    b.box("Explain the boundary", "The product chart uses the standard price and monthly units. The operations sales chart includes only income entries categorized as sales. Its net figure uses all income minus expenses and payroll, so a grant increases net income without increasing sales.")
    b.source(e["budget_sources"])

    b.begin("09   /   Performance", "Measure one journey", anchor="metrics")
    b.answer("What","First contentful paint measures arrival to first visible content. Angular times NavigationStart to NavigationEnd. The API timer runs from request dispatch to the response or failure.")
    b.answer("Why","A visitor can experience a delay at any of these stages. The three clocks help identify which one took longer.")
    b.answer("How","Allow performance monitoring in Cookie preferences, open Shop and change the theme. The local admin screen <b>#/performance</b> shows this tab's samples. The hosted dashboard aggregates consented sessions.")
    b.title("Hosted dashboard")
    hosted = e["hosted_dashboard"]
    b.figure(evidence_dir / hosted["screenshot"], crop=(64,206,1268,514))
    b.p("All three charts remained on "+pdf_link(hosted["url"],"ChefShop performance")+" after reload (project access required). Each chart takes the 50th percentile of <b>durationMs</b> for its event, grouped by hour over the last day.",size=9.9,leading=13.6)
    b.p("Inspect a chart &nbsp; " + " &nbsp; | &nbsp; ".join(pdf_link(chart["url"],chart["event"]) for chart in hosted["charts"]),size=9.2,leading=12.8)
    b.figure(evidence_dir / "local-performance-trials.png")
    b.p(e["case_full"],size=9.9,leading=13.6)
    b.p(e["ingestion_result"]+' <link href="'+e["ingestion_link"]+'" color="#15513E"><u>Open the test session in LogRocket</u></link> (project access required).',size=9.3,leading=13)
    b.source(e["metrics_sources"])

    b.begin("10   /   Quality and feedback", "What the tests establish",
            "Unit tests isolate a rule. Feature tests send a request through Laravel. A browser run checks whether the real Angular screen and the API agree.",anchor="quality")
    b.answer("What","The checks cover the frontend, server and full-stack path used for this hand-in.")
    b.answer("Why","A green component test can coexist with a broken URL or cookie flow. A successful page load alone cannot establish the correctness of a payment calculation.")
    b.answer("How",e["tests_how"])
    b.table(["Check", "Result and scope"], e["tests_long"],[.25,.75],size=9.6)
    b.title("One correction from the implementation")
    b.p(e["fix_full"])
    b.box("Debug the boundary first", e["troubleshoot"])
    b.source(e["test_sources"])

    b.begin("11   /   Demonstration", "Run it and defend the design",
            "Use a local evaluation database and the seeded teaching accounts. Choose November 2026 to see the reference payroll, ledger and performance rows.",anchor="demo")
    b.title("Start the application")
    b.p(e["run"],size=9.9,leading=14.0)
    b.p(e["accounts"],size=9.6,leading=13.6)
    b.title("Two-minute live demonstration")
    b.table(["Time", "Show", "Explain"],[
        ("0:00-0:22","Home, shop and Alfredo","Meals link to spices and tools. Show one option updating the price."),
        ("0:22-0:47","Bag, pickup and confirmation","The response supplies the final total and order number. A refresh retrieves the saved order."),
        ("0:47-1:08","Student workspace and receipt","Show Alex's module fee, one receipt and the rule that limits the view to the current student."),
        ("1:08-1:38","Accounting and chef payroll","Show the November figures. Explain which event allowances affect net pay, then show the monthly JSON option."),
        ("1:38-2:00","Performance and evidence","Explain a measured value, then show where authorization and its tests live in the repository."),
    ],[.19,.30,.51],size=9.5)
    b.box("If the examiner asks how you know", "Pick one concrete value, such as EGP 16,000 for Nadia's base plus approved allowances. Name the screen, the request, the source rows and the rule. Then explain which test or runtime check verifies the claim.")
    b.p(e["handoff"],size=9.4,leading=13.6,color="#435C54")

    b.begin("Appendix   /   Implementation reference", "Read a feature from its URL",
            "All paths in this table follow /api. Bootstrap returns the role-scoped workspace. The feature routes below perform writes or retrieve a specific resource.",anchor="reference")
    b.table(["Actor", "Endpoint and purpose"], [
        ("Visitor","GET /bootstrap and /products load the app and catalog. PUT /preferences sets theme or consent. POST /register, /login and /logout manage identity. GET /chat/options and POST /chat power the assistant."),
        ("Shopper","POST /orders creates an order. GET /orders/{id} returns one visible to the current account or the same guest session."),
        ("Account holder","GET, PATCH and DELETE /profile read, edit and close the caller's profile. Only administrators can PATCH /users/{id}/access."),
        ("Student or finance","POST /invoices/{id}/payments records a payment. A student's invoice query also checks student ownership. Finance can POST /invoices."),
        ("Chef or finance","GET /payroll?month=YYYY-MM returns pay rows. The chef role adds an ownership filter."),
        ("Finance","POST /staff or PATCH /staff/{id} changes salary schedules. POST /adjustments or DELETE /adjustments/{id} changes monthly allowances or deductions. POST /events/{id}/approve approves an event. POST /reports saves payroll."),
        ("Finance","POST /transactions, PATCH or DELETE /transactions/{id} manage the ledger. POST /performance and PATCH /performance/{id} manage monthly product contribution inputs."),
    ],[.23,.77],size=9.6)
    b.title("Trace stored data by lifetime")
    b.p("<b>MySQL</b> keeps shared business records. <b>Server sessions</b> retain identity and the random guest order owner. <b>Cookies</b> carry the session handle, anti-forgery token, theme and consent. <b>Local storage</b> retains the bag. <b>Session storage</b> retains a tab's checkout draft and retry keys. The permission-filtered workspace and recent performance samples live in memory.")
    b.box("Two meanings of performance", "The /api/performance endpoint edits a product's units and direct costs. The Angular #/performance screen reads browser timing samples for the administrator. They answer separate questions about the business and the software.")
    b.source("backend/routes/web.php &nbsp; | &nbsp; chefshop/src/app/app.routes.ts &nbsp; | &nbsp; chefshop/src/app/core/database.service.ts")

    b.begin("Appendix   /   Optional features", "A question and a confirmation",
            "The full-stack catalog assistant uses a Laravel endpoint. The separate Milestone 1 review branch answers catalog questions inside Angular. Newsletter confirmations use the full-stack mail service.", anchor="extras")
    b.title("Ask the kitchen")
    b.answer("What", "The shop assistant answers questions about meals, prices, pickup and institute workflows. Product links lead to the catalog items used to answer the question.")
    b.answer("Why", "A visitor can ask for Greek meals under EGP 150 before knowing any of their names. Fetching prices from the catalog keeps the response consistent with the shop.")
    b.answer("How", "Open <b>Ask the kitchen</b> in the footer. Try <b>Greek meals under EGP 150</b>, then open a recommendation. In the Network panel, inspect <b>POST /api/chat</b>. The response includes text, links and the engine used.")
    b.p("The local classifier compares the words in the question with labeled examples. TF-IDF gives distinctive words more weight, and cosine similarity selects the closest example. Laravel applies the cuisine and price filters to the catalog. The chat page keeps recent dialogue in memory.")
    b.p(e["hosted_chat"], size=9.8, leading=13.6)
    b.title("Newsletter confirmation")
    b.answer("What", "A student who opts into the newsletter during registration or later in Profile receives a confirmation through the configured mail transport.")
    b.answer("Why", "A person can verify that the subscription took effect. Editing an unrelated profile field should not send the confirmation again.")
    b.answer("How", e["mail_demo"])
    b.source("chefshop/src/app/assistant/chat.ts &nbsp; | &nbsp; backend/app/Http/Controllers/ChatController.php and AccountController.php &nbsp; | &nbsp; backend/app/Services/ShopIntentClassifier.php")
