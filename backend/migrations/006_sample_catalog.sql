INSERT INTO events(id,code,name,venue,category,starts_at,ticket_price,seats_available,description,highlights)
VALUES
(UUID(),'BOX-DEMO-JAZZ','Jazz by the River','Riverfront Hall, Ahmedabad','Music',UTC_DATE()+INTERVAL 8 DAY+INTERVAL 14 HOUR,450,35,'An evening of small-ensemble jazz overlooking the Sabarmati.','Instrumental live set'),
(UUID(),'BOX-DEMO-PRINT','Print Studio Saturday','Old City Studio, Ahmedabad','Workshop',UTC_DATE()+INTERVAL 12 DAY+INTERVAL 5 HOUR,650,4,'Explore hand printing in a guided studio session.','Materials included'),
(UUID(),'BOX-DEMO-WALK','Pol Heritage Walk','Kalupur, Ahmedabad','Culture',UTC_DATE()+INTERVAL 5 DAY+INTERVAL 2 HOUR,0,18,'A guided morning walk through the lanes of the old city.','Outdoor walking tour'),
(UUID(),'BOX-DEMO-STAGE','After Hours Improv','Black Box Theatre, Gandhinagar','Comedy',UTC_DATE()+INTERVAL 15 DAY+INTERVAL 14 HOUR,299,0,'An ensemble builds scenes from audience suggestions.','Live improvisation'),
(UUID(),'BOX-DEMO-FILM','Independent Shorts','City Screening Room, Ahmedabad','Film',UTC_DATE()+INTERVAL 19 DAY+INTERVAL 12 HOUR,250,45,'A curated afternoon of independent short films.','Short-film programme')
ON DUPLICATE KEY UPDATE id=events.id
