-- Sync official Fairytale Nails Nail Art Studio details from https://www.facebook.com/fairytalenailsph
-- Safe to run more than once.

update public.business_settings
   set salon_address  = '16 Holy Spirit Drive, Don Antonio, Quezon City',
       salon_facebook = 'https://www.facebook.com/fairytalenailsph',
       open_min       = 600,   -- 10:00 AM
       close_min      = 1110   -- 6:30 PM
 where id;
