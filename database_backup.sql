--
-- PostgreSQL database dump
--

\restrict LZrIvEp6Y52uUyo05Chme7gGC29iKlyxaouBdifBl4sVOrVNXDbA2Bvt5QlybqQ

-- Dumped from database version 16.10
-- Dumped by pg_dump version 16.10

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: closed_deals; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.closed_deals (
    id integer NOT NULL,
    customer_name text NOT NULL,
    customer_phone text NOT NULL,
    customer_email text,
    service_type text NOT NULL,
    total_amount integer NOT NULL,
    paid_amount integer DEFAULT 0 NOT NULL,
    closed_by integer,
    lead_id integer,
    notes text,
    closed_at timestamp without time zone DEFAULT now(),
    created_at timestamp without time zone DEFAULT now(),
    expiry_date timestamp without time zone,
    design_template text,
    domain_name text,
    subscription_package text,
    number_quantity integer,
    web_links text,
    ad_channel text,
    website_link text,
    ad_fee integer,
    service_fee integer,
    other_fee integer,
    seeding_channel text,
    seeding_region text,
    seeding_link text,
    seeding_package text,
    review_quantity integer,
    tracking_sheet_link text,
    other_service_type text,
    has_invoice boolean DEFAULT false,
    invoice_company text,
    invoice_tax_code text,
    invoice_email text,
    invoice_address text,
    closed_by_ids text,
    deposited_amount integer,
    other_fee_note text,
    vat_rate integer,
    vat_amount integer,
    renewal_hosting_fee integer,
    renewal_domain_fee integer,
    renewal_ssl_fee integer,
    renewal_vat_fee integer,
    renewal_other_fee integer,
    renewal_notes text,
    renewal_status text DEFAULT 'pending'::text
);


--
-- Name: closed_deals_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.closed_deals_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: closed_deals_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.closed_deals_id_seq OWNED BY public.closed_deals.id;


--
-- Name: company_settings; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.company_settings (
    id integer NOT NULL,
    company_name text DEFAULT 'AgencyFlow'::text NOT NULL,
    company_logo text DEFAULT 'A'::text NOT NULL,
    company_favicon text DEFAULT ''::text NOT NULL,
    custom_css text DEFAULT ''::text NOT NULL,
    custom_js text DEFAULT ''::text NOT NULL
);


--
-- Name: company_settings_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.company_settings_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: company_settings_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.company_settings_id_seq OWNED BY public.company_settings.id;


--
-- Name: content_work_logs; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.content_work_logs (
    id integer NOT NULL,
    work_date timestamp without time zone NOT NULL,
    task_name text NOT NULL,
    quantity integer DEFAULT 0 NOT NULL,
    description text,
    notes text,
    created_by integer,
    created_at timestamp without time zone DEFAULT now(),
    status text DEFAULT 'pending'::text NOT NULL,
    report_type text DEFAULT 'bai_viet'::text NOT NULL
);


--
-- Name: content_work_logs_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.content_work_logs_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: content_work_logs_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.content_work_logs_id_seq OWNED BY public.content_work_logs.id;


--
-- Name: lead_notes; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.lead_notes (
    id integer NOT NULL,
    lead_id integer NOT NULL,
    author_id integer NOT NULL,
    content text NOT NULL,
    created_at timestamp without time zone DEFAULT now()
);


--
-- Name: lead_notes_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.lead_notes_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: lead_notes_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.lead_notes_id_seq OWNED BY public.lead_notes.id;


--
-- Name: leads; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.leads (
    id integer NOT NULL,
    phone text NOT NULL,
    name text,
    email text,
    zalo text,
    source text NOT NULL,
    data_type text NOT NULL,
    status text DEFAULT 'new'::text NOT NULL,
    assigned_to integer,
    created_at timestamp without time zone DEFAULT now(),
    updated_at timestamp without time zone DEFAULT now(),
    next_follow_up timestamp without time zone,
    created_by integer
);


--
-- Name: leads_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.leads_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: leads_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.leads_id_seq OWNED BY public.leads.id;


--
-- Name: messages; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.messages (
    id integer NOT NULL,
    sender_id integer NOT NULL,
    receiver_id integer,
    conversation_id text NOT NULL,
    content text NOT NULL,
    is_read boolean DEFAULT false,
    created_at timestamp without time zone DEFAULT now()
);


--
-- Name: messages_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.messages_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: messages_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.messages_id_seq OWNED BY public.messages.id;


--
-- Name: notifications; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.notifications (
    id integer NOT NULL,
    user_id integer NOT NULL,
    type text NOT NULL,
    title text NOT NULL,
    content text,
    related_id integer,
    is_read boolean DEFAULT false,
    created_at timestamp without time zone DEFAULT now()
);


--
-- Name: notifications_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.notifications_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: notifications_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.notifications_id_seq OWNED BY public.notifications.id;


--
-- Name: tasks; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.tasks (
    id integer NOT NULL,
    title text NOT NULL,
    description text,
    status text DEFAULT 'waiting'::text NOT NULL,
    priority text DEFAULT 'medium'::text,
    assigned_to integer,
    created_by integer NOT NULL,
    deadline timestamp without time zone,
    created_at timestamp without time zone DEFAULT now(),
    department text,
    lead_id integer,
    customer_name text,
    customer_phone text,
    demo_link text,
    account_username text,
    account_password text,
    customer_email text,
    domain_name text
);


--
-- Name: tasks_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.tasks_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: tasks_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.tasks_id_seq OWNED BY public.tasks.id;


--
-- Name: users; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.users (
    id integer NOT NULL,
    username text NOT NULL,
    password text NOT NULL,
    name text NOT NULL,
    role text NOT NULL,
    department text NOT NULL,
    avatar text,
    is_online boolean DEFAULT false,
    last_active timestamp without time zone DEFAULT now(),
    phone text DEFAULT ''::text NOT NULL,
    approval_status text DEFAULT 'approved'::text,
    email text DEFAULT ''::text NOT NULL
);


--
-- Name: users_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.users_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: users_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.users_id_seq OWNED BY public.users.id;


--
-- Name: closed_deals id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.closed_deals ALTER COLUMN id SET DEFAULT nextval('public.closed_deals_id_seq'::regclass);


--
-- Name: company_settings id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.company_settings ALTER COLUMN id SET DEFAULT nextval('public.company_settings_id_seq'::regclass);


--
-- Name: content_work_logs id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.content_work_logs ALTER COLUMN id SET DEFAULT nextval('public.content_work_logs_id_seq'::regclass);


--
-- Name: lead_notes id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.lead_notes ALTER COLUMN id SET DEFAULT nextval('public.lead_notes_id_seq'::regclass);


--
-- Name: leads id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.leads ALTER COLUMN id SET DEFAULT nextval('public.leads_id_seq'::regclass);


--
-- Name: messages id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.messages ALTER COLUMN id SET DEFAULT nextval('public.messages_id_seq'::regclass);


--
-- Name: notifications id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.notifications ALTER COLUMN id SET DEFAULT nextval('public.notifications_id_seq'::regclass);


--
-- Name: tasks id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tasks ALTER COLUMN id SET DEFAULT nextval('public.tasks_id_seq'::regclass);


--
-- Name: users id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users ALTER COLUMN id SET DEFAULT nextval('public.users_id_seq'::regclass);


--
-- Data for Name: closed_deals; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.closed_deals (id, customer_name, customer_phone, customer_email, service_type, total_amount, paid_amount, closed_by, lead_id, notes, closed_at, created_at, expiry_date, design_template, domain_name, subscription_package, number_quantity, web_links, ad_channel, website_link, ad_fee, service_fee, other_fee, seeding_channel, seeding_region, seeding_link, seeding_package, review_quantity, tracking_sheet_link, other_service_type, has_invoice, invoice_company, invoice_tax_code, invoice_email, invoice_address, closed_by_ids, deposited_amount, other_fee_note, vat_rate, vat_amount, renewal_hosting_fee, renewal_domain_fee, renewal_ssl_fee, renewal_vat_fee, renewal_other_fee, renewal_notes, renewal_status) FROM stdin;
2	TNHH STU	0900000007	\N	scan_number	8000000	8000000	\N	92	Gói CRM doanh nghiệp	2026-02-15 00:00:00	2026-02-05 14:08:07.699238	2026-01-20 00:00:00	\N	\N	3	500	https://stu.com	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	f	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	pending
3	Đỗ Nam	0900000008	\N	seeding	12000000	6000000	\N	93	Seeding review Google Map	2026-02-15 00:00:00	2026-02-05 14:08:07.699238	2025-07-25 00:00:00	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	google_map	vietnam	https://maps.google.com/donam	5	100	https://docs.google.com/sheet1	\N	f	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	pending
4	Đặng Long	0900000021	\N	ads_campaign	25000000	15000000	\N	106	Chiến dịch quảng cáo Facebook	2026-02-15 00:00:00	2026-02-05 14:08:07.699238	2025-05-01 00:00:00	\N	\N	\N	\N	\N	facebook_ads	https://facebook.com/danglong	10000000	5000000	0	\N	\N	\N	\N	\N	\N	\N	f	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	pending
13	Doanh Nghiệp Bảo Minh	0901234003	baominh@dn.vn	website_design	20000000	20000000	23	\N	\N	2025-04-01 00:00:00	2026-02-07 04:35:52.622288	2026-02-01 00:00:00	Template Premium	baominh.com.vn	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	t	ABC	123123	3423@231432	982349812	[23]	\N	\N	\N	\N	850000	850000	850000	170000	150000	\N	renewed
6	Cửa Hàng VWX	0900000023	\N	other	3000000	3000000	\N	108	Đăng ký tên miền và SSL	2026-02-15 00:00:00	2026-02-05 14:08:07.699238	2026-02-10 00:00:00	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	domain	f	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	pending
8	TNHH STU	0900000037	\N	seeding	18000000	9000000	\N	122	Seeding Tripadvisor quốc tế	2026-02-15 00:00:00	2026-02-05 14:08:07.699238	2025-08-20 00:00:00	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	tripadvisor	international	https://tripadvisor.com/stu	7	200	https://docs.google.com/sheet2	\N	f	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	pending
10	TNHH STU	0900000067	stu@company.vn	other	12000000	12000000	22	152	\N	2026-02-06 00:00:00	2026-02-06 03:33:40.734202	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	t	Công ty TNHH NAM An	34234324	stu@company.vn	Trân Lâm	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	pending
21	Công Ty BĐS Phú Quốc Land	0908765001	phuquocland@bds.vn	scan_number	8000000	8000000	23	\N	\N	2025-03-01 00:00:00	2026-02-07 04:36:11.692627	2026-02-05 00:00:00	\N	\N	M1	50	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	t	\N	\N	\N	\N	[23]	\N	\N	\N	\N	3800000	\N	\N	380000	\N	\N	renewed
5	TNHH STU	0900000022	\N	website_design	20000000	20000000	\N	107	Website doanh nghiệp cao cấp	2026-02-15 00:00:00	2026-02-05 14:08:07.699238	2027-02-05 00:00:00	Mẫu Corporate Premium	tnhhstu.vn	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	f	\N	\N	\N	\N	[22]	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	pending
1	Đặng Long	0900000006	\N	website_design	15000000	10000000	\N	91	Website bán hàng online	2026-02-15 00:00:00	2026-02-05 14:08:07.699238	2026-03-15 00:00:00	Mẫu E-commerce Pro	danglong.com	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	t	ABC	2134354	h@gmail.com	34dfsd	[22,25]	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	pending
7	Doanh Nghiệp PQR	0900000036	de@gmail.com	scan_number	15000000	15000000	\N	121	Gói CRM nâng cao	2026-02-15 00:00:00	2026-02-05 14:08:07.699238	2026-02-15 00:00:00	\N	\N	M6	1000	https://pqr.com, https://pqr.vn	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	f	\N	\N	\N	\N	[22]	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	pending
11	Công Ty TNHH Sáng Tạo Việt	0901234001	sangtaoviet@company.vn	website_design	15000000	15000000	23	\N	\N	2025-03-10 00:00:00	2026-02-07 04:35:52.622288	2026-02-10 00:00:00	Template Pro A	sangtaoviet.vn	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	f	\N	\N	\N	\N	[23]	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	pending
12	Shop Thời Trang Minh Anh	0901234002	minhanh@shop.vn	website_design	12000000	12000000	24	\N	\N	2025-02-15 00:00:00	2026-02-07 04:35:52.622288	2026-02-15 00:00:00	Template Basic	minhanhfashion.vn	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	f	\N	\N	\N	\N	[24]	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	pending
14	Cửa Hàng Điện Tử HiTech	0901234004	hitech@store.vn	website_design	18000000	18000000	24	\N	\N	2025-01-20 00:00:00	2026-02-07 04:35:52.622288	2026-02-20 00:00:00	Template E-commerce	hitechstore.vn	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	f	\N	\N	\N	\N	[24]	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	pending
15	TNHH Xây Dựng Thành Công	0901234005	thanhcong@xd.vn	website_design	25000000	25000000	23	\N	\N	2025-05-05 00:00:00	2026-02-07 04:35:52.622288	2026-02-05 00:00:00	Template Corporate	thanhcongxd.vn	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	f	\N	\N	\N	\N	[23]	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	renewed
16	Công Ty Du Lịch Vietravel Plus	0901234006	vietravelplus@tour.vn	website_design	30000000	30000000	24	\N	\N	2025-02-12 00:00:00	2026-02-07 04:35:52.622288	2026-02-12 00:00:00	Template Travel	vietravelplus.vn	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	f	\N	\N	\N	\N	[24]	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	pending
17	Nhà Hàng Phố Cổ	0901234007	phoco@food.vn	website_design	10000000	10000000	23	\N	\N	2025-06-18 00:00:00	2026-02-07 04:35:52.622288	2026-02-18 00:00:00	Template Restaurant	phocofood.vn	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	f	\N	\N	\N	\N	[23]	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	contacted
18	Phòng Khám Đa Khoa An Khang	0901234008	ankhang@clinic.vn	website_design	22000000	22000000	24	\N	\N	2025-03-25 00:00:00	2026-02-07 04:35:52.622288	2026-02-25 00:00:00	Template Medical	ankhangclinic.vn	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	f	\N	\N	\N	\N	[24]	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	pending
19	Trường Mầm Non Hoa Sen	0901234009	hoasen@edu.vn	website_design	8000000	8000000	23	\N	\N	2025-04-08 00:00:00	2026-02-07 04:35:52.622288	2026-02-08 00:00:00	Template Education	hoasenedu.vn	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	f	\N	\N	\N	\N	[23]	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	pending
20	Công Ty Nội Thất Hoàng Gia	0901234010	hoanggia@furniture.vn	website_design	16000000	16000000	24	\N	\N	2025-01-30 00:00:00	2026-02-07 04:35:52.622288	2026-02-28 00:00:00	Template Luxury	hoanggiant.vn	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	f	\N	\N	\N	\N	[24]	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	cancelled
22	Spa & Beauty Ngọc Trinh	0908765002	ngoctrinh@spa.vn	scan_number	5000000	5000000	24	\N	\N	2025-02-10 00:00:00	2026-02-07 04:36:11.692627	2026-02-10 00:00:00	\N	\N	M2	30	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	f	\N	\N	\N	\N	[24]	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	pending
23	Nha Khoa Smile Dental	0908765003	smile@dental.vn	scan_number	12000000	12000000	23	\N	\N	2025-04-15 00:00:00	2026-02-07 04:36:11.692627	2026-02-15 00:00:00	\N	\N	M3	100	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	f	\N	\N	\N	\N	[23]	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	contacted
24	Đại Lý Xe Ô Tô Trường Hải	0908765004	truonghai@oto.vn	scan_number	15000000	15000000	24	\N	\N	2025-01-20 00:00:00	2026-02-07 04:36:11.692627	2026-02-20 00:00:00	\N	\N	M5	200	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	f	\N	\N	\N	\N	[24]	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	pending
25	Trung Tâm Tiếng Anh EduStar	0908765005	edustar@edu.vn	scan_number	6000000	6000000	23	\N	\N	2025-05-08 00:00:00	2026-02-07 04:36:11.692627	2026-02-08 00:00:00	\N	\N	M1	40	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	f	\N	\N	\N	\N	[23]	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	renewed
26	Nhà Thuốc An Phúc	0908765006	anphuc@pharmacy.vn	scan_number	4000000	4000000	24	\N	\N	2025-02-22 00:00:00	2026-02-07 04:36:11.692627	2026-02-22 00:00:00	\N	\N	M0	20	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	f	\N	\N	\N	\N	[24]	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	pending
27	Công Ty Vận Tải Thành Đạt	0908765007	thanhdat@transport.vn	scan_number	10000000	10000000	23	\N	\N	2025-06-12 00:00:00	2026-02-07 04:36:11.692627	2026-02-12 00:00:00	\N	\N	M4	150	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	f	\N	\N	\N	\N	[23]	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	contacted
28	Siêu Thị Mini Mart 24h	0908765008	minimart@store.vn	scan_number	3000000	3000000	24	\N	\N	2025-03-18 00:00:00	2026-02-07 04:36:11.692627	2026-02-18 00:00:00	\N	\N	M1	25	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	f	\N	\N	\N	\N	[24]	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	pending
29	Phòng Gym FitLife Center	0908765009	fitlife@gym.vn	scan_number	7000000	7000000	23	\N	\N	2025-04-25 00:00:00	2026-02-07 04:36:11.692627	2026-02-25 00:00:00	\N	\N	M2	60	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	f	\N	\N	\N	\N	[23]	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	pending
30	Công Ty Luật Công Lý	0908765010	congly@law.vn	scan_number	9000000	9000000	24	\N	\N	2025-01-28 00:00:00	2026-02-07 04:36:11.692627	2026-02-28 00:00:00	\N	\N	M3	80	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	f	\N	\N	\N	\N	[24]	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	cancelled
\.


--
-- Data for Name: company_settings; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.company_settings (id, company_name, company_logo, company_favicon, custom_css, custom_js) FROM stdin;
1	Maxweb.vn	data:image/png;base64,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	data:image/png;base64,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		
\.


--
-- Data for Name: content_work_logs; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.content_work_logs (id, work_date, task_name, quantity, description, notes, created_by, created_at, status, report_type) FROM stdin;
1	2026-02-06 00:00:00	Triển khai Backlink Profile cho KH Minh Phát	15	https://minhphat.com/blog/post-1\nhttps://minhphat.com/blog/post-2\nhttps://minhphat.com/blog/post-3	Hoàn thành đúng tiến độ	27	2026-02-06 07:19:16.007138	reviewing	backlink
2	2026-02-06 00:00:00	Viết bài SEO website Thịnh Vượng Land	3	Bài 1: Top 10 dự án BĐS HCM 2026\nBài 2: Hướng dẫn mua nhà lần đầu\nBài 3: So sánh căn hộ vs nhà phố	Đã kiểm tra SEO on-page	27	2026-02-06 07:19:16.007138	revision	bai_viet
3	2026-02-06 00:00:00	Đăng bài fanpage KH ABC Cosmetics	5	https://facebook.com/abccosmetics/post/1\nhttps://facebook.com/abccosmetics/post/2\nhttps://facebook.com/abccosmetics/post/3\nhttps://facebook.com/abccosmetics/post/4\nhttps://facebook.com/abccosmetics/post/5	\N	27	2026-02-06 07:19:16.007138	approved	khach
4	2026-02-05 00:00:00	Thiết kế banner quảng cáo Tết cho KH Phú Mỹ	4	Banner Facebook 1200x628: 2 mẫu\nBanner Google Display 300x250: 2 mẫu	KH yêu cầu chỉnh màu lần 2	27	2026-02-06 07:19:16.007138	reviewing	khach
5	2026-02-05 00:00:00	Quay video review sản phẩm HealthCare Plus	2	Video 1: Review collagen - 3 phút\nVideo 2: Review vitamin tổng hợp - 2 phút\nhttps://drive.google.com/file/healthcareplus-video1\nhttps://drive.google.com/file/healthcareplus-video2	Đã gửi KH duyệt	27	2026-02-06 07:19:16.007138	revision	bai_viet
6	2026-02-04 00:00:00	Chạy chiến dịch Email Marketing tháng 2	1	Gửi 2500 email cho danh sách KH tiềm năng\nTỷ lệ mở: 24%\nTỷ lệ click: 8.5%	Cần tối ưu tiêu đề email	27	2026-02-06 07:19:16.007138	approved	bai_viet
7	2026-02-04 00:00:00	Nghiên cứu từ khóa cho dự án mới Smart Home	50	Phân tích 50 từ khóa chính\nVolume trung bình: 1200/tháng\nĐộ khó: Medium\nhttps://docs.google.com/spreadsheets/smarthome-keywords	Đợi duyệt từ Head	27	2026-02-06 07:19:16.007138	reviewing	bai_viet
8	2026-02-04 00:00:00	Tối ưu Google My Business cho 3 chi nhánh	3	Chi nhánh Q1: Cập nhật ảnh + giờ mở cửa\nChi nhánh Q7: Thêm bài viết mới\nChi nhánh Thủ Đức: Trả lời 12 review	\N	27	2026-02-06 07:19:16.007138	revision	bai_viet
9	2026-02-03 00:00:00	Lên kế hoạch content tháng 3 cho KH VinGroup	1	Lịch đăng 30 ngày: 60 bài\nPhân bổ: 20 bài Facebook, 20 bài Instagram, 10 bài TikTok, 10 bài Blog\nhttps://docs.google.com/calendar/vingroup-content-march	Đã trình duyệt Manager	27	2026-02-06 07:19:16.007138	approved	khach
10	2026-02-03 00:00:00	Audit SEO website khách hàng TechViet	1	Kiểm tra 150 trang\nLỗi 404: 12 trang\nThiếu meta description: 35 trang\nTốc độ tải trung bình: 3.2s\nhttps://docs.google.com/report/techviet-seo-audit	Cần họp với KH để báo cáo	27	2026-02-06 07:19:16.007138	reviewing	khach
11	2026-02-06 00:00:00	Viết 2 bài conetnt	2	abc.nv\nabc.nv	\N	29	2026-02-06 08:49:59.547224	pending	bai_viet
12	2026-02-06 00:00:00	Viết bài viết công ty	2	abc.vn\nabc.vn	\N	29	2026-02-06 14:10:09.194562	approved	bai_viet
\.


--
-- Data for Name: lead_notes; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.lead_notes (id, lead_id, author_id, content, created_at) FROM stdin;
6	160	22	Hỗ trợ tư vấn mẫu	2026-01-30 06:30:00.543309
7	161	22	Khách quan tâm thiết kế web	2026-02-03 03:12:08.3102
8	149	22	Thiết kế web	2026-02-03 06:32:09.810211
9	135	22	Hỗ trợ	2026-02-03 06:41:26.971979
\.


--
-- Data for Name: leads; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.leads (id, phone, name, email, zalo, source, data_type, status, assigned_to, created_at, updated_at, next_follow_up, created_by) FROM stdin;
160	0985454454	Anh Trần		0985454454	ads	website_design	interested	24	2026-01-30 06:30:00.283447	2026-01-30 06:30:31.157	2026-02-09 04:00:00	22
162	0802398540	Trần Nhâm		0984059873	sale	website_design	new	23	2026-02-06 02:53:10.189739	2026-02-06 02:53:10.189739	\N	22
161	0943254323	Trần Nhâm		0943254323	ads	website_design	interested	23	2026-02-03 03:12:07.621411	2026-02-06 09:38:26.347	2026-02-10 07:00:00	22
103	0900000018	Cửa Hàng GHI	ghi@company.vn	\N	ads	scan_number	interested	24	2026-01-30 04:45:11.638941	2026-02-03 04:04:08.133	2026-02-03 21:00:00	22
85	0900000000	Nguyễn Văn An	\N	\N	ads	website_design	new	24	2026-01-30 04:45:11.570054	2026-01-30 04:45:11.570054	\N	22
86	0900000001	Trần Thị Bình	\N	\N	sale	website_design	new	28	2026-01-30 04:45:11.574985	2026-01-30 04:45:11.574985	\N	23
87	0900000002	Lê Minh Cường	\N	\N	intro	website_design	new	23	2026-01-30 04:45:11.578614	2026-01-30 04:45:11.578614	\N	22
88	0900000003	Cửa Hàng GHI	ghi@company.vn	\N	ads	website_design	interested	24	2026-01-30 04:45:11.582236	2026-01-30 04:45:11.582236	\N	23
89	0900000004	Hoàng Hải	\N	\N	sale	website_design	interested	28	2026-01-30 04:45:11.585372	2026-01-30 04:45:11.585372	\N	22
90	0900000005	Vũ Khánh	\N	\N	intro	website_design	interested	23	2026-01-30 04:45:11.588623	2026-01-30 04:45:11.588623	\N	23
91	0900000006	Đặng Long	\N	\N	ads	website_design	customer	24	2026-01-30 04:45:11.592175	2026-01-30 04:45:11.592175	\N	22
92	0900000007	TNHH STU	stu@company.vn	\N	sale	website_design	customer	28	2026-01-30 04:45:11.594993	2026-01-30 04:45:11.594993	\N	23
93	0900000008	Đỗ Nam	\N	0900000008	intro	website_design	customer	23	2026-01-30 04:45:11.598296	2026-01-30 04:45:11.598296	\N	22
94	0900000009	Shop YZA	yza@company.vn	0900000009	ads	website_design	no_response	24	2026-01-30 04:45:11.610801	2026-01-30 04:45:11.610801	\N	23
95	0900000010	Công Ty BCD	bcd@company.vn	0900000010	sale	website_design	no_response	28	2026-01-30 04:45:11.613911	2026-01-30 04:45:11.613911	\N	22
96	0900000011	Dương Sơn	\N	0900000011	intro	website_design	no_response	23	2026-01-30 04:45:11.617683	2026-01-30 04:45:11.617683	\N	23
97	0900000012	TNHH HIJ	hij@company.vn	0900000012	ads	website_design	not_interested	24	2026-01-30 04:45:11.620569	2026-01-30 04:45:11.620569	\N	22
98	0900000013	Võ Tuấn	\N	0900000013	sale	website_design	not_interested	28	2026-01-30 04:45:11.623767	2026-01-30 04:45:11.623767	\N	23
99	0900000014	Shop NOP	nop@company.vn	\N	intro	website_design	not_interested	23	2026-01-30 04:45:11.62671	2026-01-30 04:45:11.62671	\N	22
100	0900000015	Công Ty ABC	abc@company.vn	0900000015	ads	scan_number	new	24	2026-01-30 04:45:11.629728	2026-01-30 04:45:11.629728	\N	23
101	0900000016	Doanh Nghiệp XYZ	xyz@company.vn	\N	sale	scan_number	new	28	2026-01-30 04:45:11.632759	2026-01-30 04:45:11.632759	\N	22
102	0900000017	TNHH DEF	def@company.vn	0900000017	intro	scan_number	new	23	2026-01-30 04:45:11.636271	2026-01-30 04:45:11.636271	\N	23
104	0900000019	Hoàng Hải	\N	\N	sale	scan_number	interested	28	2026-01-30 04:45:11.642205	2026-01-30 04:45:11.642205	\N	23
105	0900000020	Vũ Khánh	\N	\N	intro	scan_number	interested	23	2026-01-30 04:45:11.644932	2026-01-30 04:45:11.644932	\N	22
106	0900000021	Đặng Long	\N	0900000021	ads	scan_number	customer	24	2026-01-30 04:45:11.64868	2026-01-30 04:45:11.64868	\N	23
107	0900000022	TNHH STU	stu@company.vn	\N	sale	scan_number	customer	28	2026-01-30 04:45:11.651912	2026-01-30 04:45:11.651912	\N	22
108	0900000023	Cửa Hàng VWX	vwx@company.vn	\N	intro	scan_number	customer	23	2026-01-30 04:45:11.65486	2026-01-30 04:45:11.65486	\N	23
109	0900000024	Shop YZA	yza@company.vn	0900000024	ads	scan_number	no_response	24	2026-01-30 04:45:11.657464	2026-01-30 04:45:11.657464	\N	22
110	0900000025	Ngô Quân	\N	\N	sale	scan_number	no_response	28	2026-01-30 04:45:11.660341	2026-01-30 04:45:11.660341	\N	23
111	0900000026	Doanh Nghiệp EFG	efg@company.vn	0900000026	intro	scan_number	no_response	23	2026-01-30 04:45:11.66384	2026-01-30 04:45:11.66384	\N	22
112	0900000027	Lý Tâm	\N	0900000027	ads	scan_number	not_interested	24	2026-01-30 04:45:11.666689	2026-01-30 04:45:11.666689	\N	23
113	0900000028	Cửa Hàng KLM	klm@company.vn	0900000028	sale	scan_number	not_interested	28	2026-01-30 04:45:11.669406	2026-01-30 04:45:11.669406	\N	22
114	0900000029	Shop NOP	nop@company.vn	\N	intro	scan_number	not_interested	23	2026-01-30 04:45:11.672714	2026-01-30 04:45:11.672714	\N	23
115	0900000030	Công Ty ABC	abc@company.vn	0900000030	ads	google_map	new	24	2026-01-30 04:45:11.675457	2026-01-30 04:45:11.675457	\N	22
116	0900000031	Doanh Nghiệp XYZ	xyz@company.vn	0900000031	sale	google_map	new	28	2026-01-30 04:45:11.679935	2026-01-30 04:45:11.679935	\N	23
117	0900000032	Lê Minh Cường	\N	\N	intro	google_map	new	23	2026-01-30 04:45:11.682995	2026-01-30 04:45:11.682995	\N	22
118	0900000033	Cửa Hàng GHI	ghi@company.vn	0900000033	ads	google_map	interested	24	2026-01-30 04:45:11.685695	2026-01-30 04:45:11.685695	\N	23
119	0900000034	Shop JKL	jkl@company.vn	0900000034	sale	google_map	interested	28	2026-01-30 04:45:11.688165	2026-01-30 04:45:11.688165	\N	22
120	0900000035	Vũ Khánh	\N	0900000035	intro	google_map	interested	23	2026-01-30 04:45:11.69315	2026-01-30 04:45:11.69315	\N	23
121	0900000036	Doanh Nghiệp PQR	pqr@company.vn	\N	ads	google_map	customer	24	2026-01-30 04:45:11.696183	2026-01-30 04:45:11.696183	\N	22
122	0900000037	TNHH STU	stu@company.vn	\N	sale	google_map	customer	28	2026-01-30 04:45:11.699147	2026-01-30 04:45:11.699147	\N	23
123	0900000038	Đỗ Nam	\N	\N	intro	google_map	customer	23	2026-01-30 04:45:11.70175	2026-01-30 04:45:11.70175	\N	22
124	0900000039	Shop YZA	yza@company.vn	\N	ads	google_map	no_response	24	2026-01-30 04:45:11.704248	2026-01-30 04:45:11.704248	\N	23
125	0900000040	Công Ty BCD	bcd@company.vn	0900000040	sale	google_map	no_response	28	2026-01-30 04:45:11.706995	2026-01-30 04:45:11.706995	\N	22
126	0900000041	Doanh Nghiệp EFG	efg@company.vn	\N	intro	google_map	no_response	23	2026-01-30 04:45:11.709138	2026-01-30 04:45:11.709138	\N	23
127	0900000042	Lý Tâm	\N	\N	ads	google_map	not_interested	24	2026-01-30 04:45:11.712039	2026-01-30 04:45:11.712039	\N	22
128	0900000043	Cửa Hàng KLM	klm@company.vn	0900000043	sale	google_map	not_interested	28	2026-01-30 04:45:11.714612	2026-01-30 04:45:11.714612	\N	23
129	0900000044	Shop NOP	nop@company.vn	0900000044	intro	google_map	not_interested	23	2026-01-30 04:45:11.717051	2026-01-30 04:45:11.717051	\N	22
130	0900000045	Công Ty ABC	abc@company.vn	\N	ads	ads_campaign	new	24	2026-01-30 04:45:11.719112	2026-01-30 04:45:11.719112	\N	23
131	0900000046	Trần Thị Bình	\N	0900000046	sale	ads_campaign	new	28	2026-01-30 04:45:11.721846	2026-01-30 04:45:11.721846	\N	22
132	0900000047	TNHH DEF	def@company.vn	\N	intro	ads_campaign	new	23	2026-01-30 04:45:11.724577	2026-01-30 04:45:11.724577	\N	23
133	0900000048	Phạm Đức	\N	\N	ads	ads_campaign	interested	24	2026-01-30 04:45:11.727199	2026-01-30 04:45:11.727199	\N	22
134	0900000049	Hoàng Hải	\N	\N	sale	ads_campaign	interested	28	2026-01-30 04:45:11.730305	2026-01-30 04:45:11.730305	\N	23
136	0900000051	Doanh Nghiệp PQR	pqr@company.vn	\N	ads	ads_campaign	customer	24	2026-01-30 04:45:11.735926	2026-01-30 04:45:11.735926	\N	23
137	0900000052	TNHH STU	stu@company.vn	0900000052	sale	ads_campaign	customer	28	2026-01-30 04:45:11.738572	2026-01-30 04:45:11.738572	\N	22
138	0900000053	Cửa Hàng VWX	vwx@company.vn	0900000053	intro	ads_campaign	customer	23	2026-01-30 04:45:11.741079	2026-01-30 04:45:11.741079	\N	23
139	0900000054	Shop YZA	yza@company.vn	\N	ads	ads_campaign	no_response	24	2026-01-30 04:45:11.743329	2026-01-30 04:45:11.743329	\N	22
140	0900000055	Ngô Quân	\N	\N	sale	ads_campaign	no_response	28	2026-01-30 04:45:11.746023	2026-01-30 04:45:11.746023	\N	23
141	0900000056	Dương Sơn	\N	0900000056	intro	ads_campaign	no_response	23	2026-01-30 04:45:11.7489	2026-01-30 04:45:11.7489	\N	22
142	0900000057	Lý Tâm	\N	0900000057	ads	ads_campaign	not_interested	24	2026-01-30 04:45:11.751891	2026-01-30 04:45:11.751891	\N	23
143	0900000058	Cửa Hàng KLM	klm@company.vn	0900000058	sale	ads_campaign	not_interested	28	2026-01-30 04:45:11.754918	2026-01-30 04:45:11.754918	\N	22
144	0900000059	Phan Vinh	\N	\N	intro	ads_campaign	not_interested	23	2026-01-30 04:45:11.758162	2026-01-30 04:45:11.758162	\N	23
145	0900000060	Nguyễn Văn An	\N	\N	ads	other	new	24	2026-01-30 04:45:11.760973	2026-01-30 04:45:11.760973	\N	22
146	0900000061	Doanh Nghiệp XYZ	xyz@company.vn	0900000061	sale	other	new	28	2026-01-30 04:45:11.763751	2026-01-30 04:45:11.763751	\N	23
147	0900000062	TNHH DEF	def@company.vn	\N	intro	other	new	23	2026-01-30 04:45:11.766196	2026-01-30 04:45:11.766196	\N	22
151	0900000066	Doanh Nghiệp PQR	pqr@company.vn	\N	ads	other	customer	24	2026-01-30 04:45:11.777841	2026-01-30 04:45:11.777841	\N	22
152	0900000067	TNHH STU	stu@company.vn	\N	sale	other	customer	28	2026-01-30 04:45:11.780744	2026-01-30 04:45:11.780744	\N	23
154	0900000069	Hồ Phong	\N	\N	ads	other	no_response	24	2026-01-30 04:45:11.786369	2026-01-30 04:45:11.786369	\N	23
155	0900000070	Công Ty BCD	bcd@company.vn	\N	sale	other	no_response	28	2026-01-30 04:45:11.789643	2026-01-30 04:45:11.789643	\N	22
156	0900000071	Dương Sơn	\N	\N	intro	other	no_response	23	2026-01-30 04:45:11.79272	2026-01-30 04:45:11.79272	\N	23
157	0900000072	TNHH HIJ	hij@company.vn	0900000072	ads	other	not_interested	24	2026-01-30 04:45:11.796103	2026-01-30 04:45:11.796103	\N	22
158	0900000073	Cửa Hàng KLM	klm@company.vn	\N	sale	other	not_interested	28	2026-01-30 04:45:11.798997	2026-01-30 04:45:11.798997	\N	23
159	0900000074	Shop NOP	nop@company.vn	\N	intro	other	not_interested	23	2026-01-30 04:45:11.801876	2026-01-30 04:45:11.801876	\N	22
150	0900000065	Vũ Khánh	\N	0900000065	intro	other	interested	23	2026-01-30 04:45:11.774911	2026-02-03 03:10:49.936	2026-02-04 21:00:00	23
148	0900000063	Cửa Hàng GHI	ghi@company.vn	\N	ads	other	interested	24	2026-01-30 04:45:11.769107	2026-02-03 04:04:32.418	2026-02-01 14:00:00	23
149	0900000064	Shop JKL	jkl@company.vn	0900000064	sale	other	interested	24	2026-01-30 04:45:11.771854	2026-02-03 06:32:11.336	2026-02-05 03:00:00	22
135	0900000050	Công Ty MNO	mno@company.vn	\N	intro	ads_campaign	interested	23	2026-01-30 04:45:11.733045	2026-02-03 06:41:18.707	2026-02-03 19:03:00	22
153	0900000068	Đỗ Nam	\N	\N	intro	other	interested	23	2026-01-30 04:45:11.783703	2026-02-03 06:45:50.714	2026-02-04 03:00:00	22
\.


--
-- Data for Name: messages; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.messages (id, sender_id, receiver_id, conversation_id, content, is_read, created_at) FROM stdin;
1	22	25	22-25	hi	t	2026-02-06 04:17:22.628432
2	25	22	22-25	hi	t	2026-02-06 04:18:18.200442
4	22	25	22-25	hi	t	2026-02-06 04:25:23.350729
5	25	\N	group	hi	t	2026-02-06 04:25:58.064798
6	25	22	22-25	😍	t	2026-02-06 04:26:06.014307
7	22	25	22-25	hi	t	2026-02-06 09:56:11.474689
8	22	25	22-25	hi	t	2026-02-06 09:57:04.879808
9	22	25	22-25	hiu	t	2026-02-06 09:59:08.531321
3	22	23	22-23	Test message from widget	t	2026-02-06 04:23:55.247052
10	22	\N	group	hi	t	2026-02-06 14:27:53.205916
11	22	25	22-25	hi	f	2026-02-06 15:05:43.367543
\.


--
-- Data for Name: notifications; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.notifications (id, user_id, type, title, content, related_id, is_read, created_at) FROM stdin;
16	22	task_assigned	Cập nhật trạng thái công việc	Tính FA chuyển task "Thiết kế website" sang "Chờ duyệt"	10	t	2026-02-06 04:41:51.665033
13	22	task_assigned	Cập nhật trạng thái công việc	Task "Thiết kế website ABC" đã chuyển sang "Hoàn thành"	11	t	2026-02-06 04:26:39.521366
4	24	task_assigned	Lịch hẹn chăm sóc khách hàng	Bạn có lịch hẹn chăm sóc khách hàng Shop JKL	149	t	2026-02-03 06:32:11.340017
3	24	lead_assigned	Bạn có khách hàng mới	Điền Văn Hoàn đã giao cho bạn khách hàng: Shop JKL	149	t	2026-02-03 06:30:32.090183
5	23	lead_assigned	Lịch hẹn chăm sóc mới	Lịch hẹn chăm sóc khách hàng: Công Ty MNO	135	t	2026-02-03 06:41:18.745919
6	23	lead_assigned	Lịch hẹn chăm sóc mới	Lịch hẹn chăm sóc khách hàng: Đỗ Nam	153	t	2026-02-03 06:45:50.725777
7	22	lead_assigned	Lịch hẹn chăm sóc mới	Điền Văn Hoàn đặt lịch hẹn cho Đỗ Nam	153	t	2026-02-03 06:45:50.738278
8	26	task_assigned	Bạn có task mới	Task: "Thiết kế website ABC"	11	t	2026-02-03 07:00:24.474219
12	22	system	Tài khoản mới đăng ký	Trần Văn Test đã đăng ký tài khoản và đang chờ duyệt	31	t	2026-02-06 02:42:35.950597
9	22	task_assigned	Task mới được tạo	Tính FA tạo task: "Thiết kế website ABC"	11	t	2026-02-03 07:00:24.478423
11	22	task_assigned	Task mới được tạo	Tính FA tạo task: "Thiết kế website bất động sản bds25"	12	t	2026-02-03 08:00:39.728765
10	26	task_assigned	Bạn có task mới	Task: "Thiết kế website bất động sản bds25"	12	t	2026-02-03 08:00:39.711921
17	27	content_work_log	Báo cáo công việc mới	Nhân viên Content đã thêm báo cáo: Viết 2 bài conetnt	11	t	2026-02-06 08:49:59.802221
15	26	task_assigned	Cập nhật trạng thái công việc của bạn	Điền Văn Hoàn chuyển task "Thiết kế website bất động sản bds25" sang "Đang xử lý"	12	t	2026-02-06 04:33:19.911841
14	25	task_assigned	Cập nhật trạng thái công việc	Điền Văn Hoàn chuyển task "Thiết kế website bất động sản bds25" sang "Đang xử lý"	12	t	2026-02-06 04:33:19.907666
18	22	content_work_log	Báo cáo công việc mới	Nhân viên Content đã thêm báo cáo: Viết 2 bài conetnt	11	t	2026-02-06 08:49:59.894484
19	23	lead_assigned	Lịch hẹn chăm sóc mới	Lịch hẹn chăm sóc khách hàng: Trần Nhâm	161	f	2026-02-06 09:38:26.354201
20	22	lead_assigned	Lịch hẹn chăm sóc mới	Điền Văn Hoàn đặt lịch hẹn cho Trần Nhâm	161	f	2026-02-06 09:38:26.366626
22	22	content_work_log	Báo cáo công việc mới	Nhân viên Content đã thêm báo cáo: Viết bài viết công ty	12	f	2026-02-06 14:10:09.510282
21	27	content_work_log	Báo cáo công việc mới	Nhân viên Content đã thêm báo cáo: Viết bài viết công ty	12	t	2026-02-06 14:10:09.506685
23	29	content_work_log	Cập nhật trạng thái báo cáo	Vũ Trưởng Phòng Content đã chuyển báo cáo "Viết bài viết công ty" sang "Đã duyệt"	12	f	2026-02-06 14:14:51.728182
24	22	content_work_log	Cập nhật trạng thái báo cáo	Vũ Trưởng Phòng Content đã chuyển báo cáo "Viết bài viết công ty" sang "Đã duyệt"	12	f	2026-02-06 14:14:51.733834
25	27	task_assigned	Bạn có task mới	Trường Cấy Nhanh giao task: "ABC"	13	f	2026-02-07 02:31:36.910824
26	22	task_assigned	Task mới được tạo	Trường Cấy Nhanh tạo task: "ABC"	13	f	2026-02-07 02:31:36.917529
28	27	task_assigned	Task mới trong phòng ban	Điền Văn Hoàn tạo task: "Test task cho content employee"	14	f	2026-02-07 02:42:43.705233
27	29	task_assigned	Bạn có task mới	Điền Văn Hoàn giao task: "Test task cho content employee"	14	t	2026-02-07 02:42:43.699561
29	22	task_assigned	Cập nhật trạng thái công việc	Nhân viên Content chuyển task "Test task cho content employee" sang "Đang xử lý"	14	f	2026-02-07 02:43:15.619384
30	27	task_assigned	Cập nhật trạng thái công việc	Nhân viên Content chuyển task "Test task cho content employee" sang "Đang xử lý"	14	f	2026-02-07 02:43:15.635008
\.


--
-- Data for Name: tasks; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.tasks (id, title, description, status, priority, assigned_to, created_by, deadline, created_at, department, lead_id, customer_name, customer_phone, demo_link, account_username, account_password, customer_email, domain_name) FROM stdin;
7	Thiết kế giao diện website Agency	Hoàn thiện bản design figma cho khách hàng X	processing	high	26	25	\N	2026-01-30 04:45:11.805988	technical	\N	\N	\N	\N	\N	\N	\N	\N
8	Viết bài SEO tháng 5	Bộ 10 bài từ khóa chính	waiting	medium	27	22	\N	2026-01-30 04:45:11.809802	content	\N	\N	\N	\N	\N	\N	\N	\N
9	Thiết kế website	Thiết kế mẫu abc	waiting	medium	26	22	2026-02-04 00:00:00	2026-01-30 07:06:28.8226	technical	93	Đỗ Nam	0900000008	bds.maxweb.vn	admin	hoandv	\N	\N
11	Thiết kế website ABC	Thiết kế web	completed	medium	26	25	2026-02-07 00:00:00	2026-02-03 07:00:24.459618	technical	92	TNHH STU	0900000007	abc.vn	admin	hoandvh	stu@company.vn	\N
10	Thiết kế website	Thiết kế website	pending_approval	medium	25	22	2026-02-04 00:00:00	2026-01-30 07:08:03.540307	technical	92	TNHH STU	0900000007	Thiết kế website	admin	hoandvh	stu@company.vn	\N
12	Thiết kế website bất động sản bds25	Thiết kế website bất động sản bds25	processing	medium	25	25	2026-02-07 00:00:00	2026-02-03 08:00:39.673588	technical	136	Doanh Nghiệp PQR	0900000051	abcnd	admin	hoandvh	pqr@company.vn	asdasdsa.vn
14	Test task cho content employee	Test notification	processing	medium	29	22	2026-02-28 00:00:00	2026-02-07 02:42:43.672547	content	\N	\N	\N	\N	\N	\N	\N	\N
\.


--
-- Data for Name: users; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.users (id, username, password, name, role, department, avatar, is_online, last_active, phone, approval_status, email) FROM stdin;
22	admin	admin	Điền Văn Hoàn	manager	board	data:image/jpeg;base64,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	f	2026-02-06 14:31:19.195		approved	
23	head_sales	123	Trường Cấy Nhanh	head	sales	data:image/jpeg;base64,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	f	2026-01-30 04:45:11.545227		approved	
29	content_employee	123	Nhân viên Content	employee	content	data:image/jpeg;base64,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	f	2026-02-07 02:57:46.504		approved	
24	staff_sales	123	Lê Nhân Viên Sales	employee	sales	/assets/avatar-staff-sales.png	f	2026-01-30 04:45:11.549484		approved	
26	staff_tech	123	Hoàng Nhân Viên Tech	employee	technical	/assets/avatar-staff-tech.png	f	2026-01-30 04:45:11.557524		approved	
28	staff_sales2	123	Đào Nhân Viên Sales 2	employee	sales	/assets/avatar-staff-sales-2.png	f	2026-01-30 04:45:11.564914		approved	
31	test1	kobaogioquen	Trần Văn Test	employee	content	\N	f	2026-02-06 02:42:35.895353	098584442	approved	test1@gmail.com
25	head_tech	123	Tính FA	head	technical	data:image/jpeg;base64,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	f	2026-02-06 04:18:11.526		approved	
27	head_content	123	Vũ Trưởng Phòng Content	head	content	/assets/avatar-content.png	f	2026-02-06 08:52:19.448		approved	
\.


--
-- Name: closed_deals_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.closed_deals_id_seq', 30, true);


--
-- Name: company_settings_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.company_settings_id_seq', 1, true);


--
-- Name: content_work_logs_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.content_work_logs_id_seq', 12, true);


--
-- Name: lead_notes_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.lead_notes_id_seq', 9, true);


--
-- Name: leads_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.leads_id_seq', 162, true);


--
-- Name: messages_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.messages_id_seq', 11, true);


--
-- Name: notifications_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.notifications_id_seq', 30, true);


--
-- Name: tasks_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.tasks_id_seq', 14, true);


--
-- Name: users_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.users_id_seq', 31, true);


--
-- Name: closed_deals closed_deals_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.closed_deals
    ADD CONSTRAINT closed_deals_pkey PRIMARY KEY (id);


--
-- Name: company_settings company_settings_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.company_settings
    ADD CONSTRAINT company_settings_pkey PRIMARY KEY (id);


--
-- Name: content_work_logs content_work_logs_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.content_work_logs
    ADD CONSTRAINT content_work_logs_pkey PRIMARY KEY (id);


--
-- Name: lead_notes lead_notes_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.lead_notes
    ADD CONSTRAINT lead_notes_pkey PRIMARY KEY (id);


--
-- Name: leads leads_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.leads
    ADD CONSTRAINT leads_pkey PRIMARY KEY (id);


--
-- Name: messages messages_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.messages
    ADD CONSTRAINT messages_pkey PRIMARY KEY (id);


--
-- Name: notifications notifications_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.notifications
    ADD CONSTRAINT notifications_pkey PRIMARY KEY (id);


--
-- Name: tasks tasks_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tasks
    ADD CONSTRAINT tasks_pkey PRIMARY KEY (id);


--
-- Name: users users_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_pkey PRIMARY KEY (id);


--
-- Name: users users_username_unique; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_username_unique UNIQUE (username);


--
-- Name: closed_deals closed_deals_closed_by_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.closed_deals
    ADD CONSTRAINT closed_deals_closed_by_users_id_fk FOREIGN KEY (closed_by) REFERENCES public.users(id);


--
-- Name: closed_deals closed_deals_lead_id_leads_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.closed_deals
    ADD CONSTRAINT closed_deals_lead_id_leads_id_fk FOREIGN KEY (lead_id) REFERENCES public.leads(id);


--
-- Name: content_work_logs content_work_logs_created_by_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.content_work_logs
    ADD CONSTRAINT content_work_logs_created_by_users_id_fk FOREIGN KEY (created_by) REFERENCES public.users(id);


--
-- Name: lead_notes lead_notes_author_id_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.lead_notes
    ADD CONSTRAINT lead_notes_author_id_users_id_fk FOREIGN KEY (author_id) REFERENCES public.users(id);


--
-- Name: lead_notes lead_notes_lead_id_leads_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.lead_notes
    ADD CONSTRAINT lead_notes_lead_id_leads_id_fk FOREIGN KEY (lead_id) REFERENCES public.leads(id);


--
-- Name: leads leads_assigned_to_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.leads
    ADD CONSTRAINT leads_assigned_to_users_id_fk FOREIGN KEY (assigned_to) REFERENCES public.users(id);


--
-- Name: leads leads_created_by_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.leads
    ADD CONSTRAINT leads_created_by_users_id_fk FOREIGN KEY (created_by) REFERENCES public.users(id);


--
-- Name: messages messages_receiver_id_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.messages
    ADD CONSTRAINT messages_receiver_id_users_id_fk FOREIGN KEY (receiver_id) REFERENCES public.users(id);


--
-- Name: messages messages_sender_id_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.messages
    ADD CONSTRAINT messages_sender_id_users_id_fk FOREIGN KEY (sender_id) REFERENCES public.users(id);


--
-- Name: notifications notifications_user_id_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.notifications
    ADD CONSTRAINT notifications_user_id_users_id_fk FOREIGN KEY (user_id) REFERENCES public.users(id);


--
-- Name: tasks tasks_assigned_to_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tasks
    ADD CONSTRAINT tasks_assigned_to_users_id_fk FOREIGN KEY (assigned_to) REFERENCES public.users(id);


--
-- Name: tasks tasks_created_by_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tasks
    ADD CONSTRAINT tasks_created_by_users_id_fk FOREIGN KEY (created_by) REFERENCES public.users(id);


--
-- Name: tasks tasks_lead_id_leads_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tasks
    ADD CONSTRAINT tasks_lead_id_leads_id_fk FOREIGN KEY (lead_id) REFERENCES public.leads(id);


--
-- PostgreSQL database dump complete
--

\unrestrict LZrIvEp6Y52uUyo05Chme7gGC29iKlyxaouBdifBl4sVOrVNXDbA2Bvt5QlybqQ

