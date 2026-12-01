import java.io.BufferedReader;
import java.io.FileReader;
import java.io.IOException;
import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.ResultSet;
import java.sql.Statement;
import java.text.SimpleDateFormat;
import java.util.Date;

public class DemoBuggy {

    // BUG: Vulnerability - Hardcoded API Key
    private static final String API_KEY = "AIzaSyD-fakeKeyReviewAgent1234567";
    
    // BUG: Thread Safety - SimpleDateFormat is not thread-safe and should not be shared as static member without sync
    private static final SimpleDateFormat DATE_FORMAT = new SimpleDateFormat("yyyy-MM-dd");

    public String formatCurrentDate() {
        return DATE_FORMAT.format(new Date());
    }

    public void readConfigFile(String filename) {
        BufferedReader reader = null;
        try {
            // BUG: Resource Leak - If reader initialization fails or exception occurs, resource leaks
            // Also, should use try-with-resources.
            reader = new BufferedReader(new FileReader(filename));
            String line;
            while ((line = reader.readLine()) != null) {
                System.out.println(line);
            }
        } catch (IOException e) {
            e.printStackTrace();
        } finally {
            // BUG: Potential NullPointerException if reader is null, and closing reader itself can throw an exception
            try {
                reader.close();
            } catch (Exception e) {
                // Suppressed
            }
        }
    }

    public boolean checkUserAccess(String userId) {
        // BUG: Potential NullPointerException - calling equals() on a potentially null variable userId or using input without null check
        if (userId.equals("ADMIN")) {
            return true;
        }
        return false;
    }

    public void fetchDatabaseVersion() {
        try {
            // BUG: Hardcoded credentials in DB connection
            Connection conn = DriverManager.getConnection("jdbc:mysql://localhost:3306/mydb", "root", "password123");
            Statement stmt = conn.createStatement();
            
            // BUG: SQL Injection vulnerability via parameter concatenation in queries
            String query = "SELECT version FROM sys_config WHERE status = 'active'";
            ResultSet rs = stmt.executeQuery(query);
            
            if (rs.next()) {
                System.out.println("DB Version: " + rs.getString(1));
            }
            
            // BUG: Resource Leak - Connection, statement, and result set are never closed in finally block
        } catch (Exception e) {
            e.printStackTrace();
        }
    }
}
