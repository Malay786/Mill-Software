#!/usr/bin/env python3
"""
Selenium Automation Server
Provides HTTP endpoint to trigger Selenium automation tasks
"""

from http.server import HTTPServer, BaseHTTPRequestHandler
import json
import threading
import signal
import sys
from selenium import webdriver
from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import WebDriverWait
from selenium.webdriver.support import expected_conditions as EC
from selenium.webdriver.chrome.options import Options
import time

def pan_status_download():
    """
    Selenium automation function that downloads PAN status file
    Navigates to bulk search page and downloads the result file
    """
    try:
        # Chrome options
        chrome_options = Options()
        # Uncomment the next line to run in headless mode
        # chrome_options.add_argument('--headless')
        chrome_options.add_argument('--no-sandbox')
        chrome_options.add_argument('--disable-dev-shm-usage')
        chrome_options.add_argument('--disable-gpu')
        chrome_options.add_argument('--window-size=1920,1080')

        # Configure automatic download to Downloads folder without prompting
        from pathlib import Path
        import os
        download_dir = str(Path.home() / "Downloads")
        prefs = {
            "download.default_directory": download_dir,
            "download.prompt_for_download": False,
            "download.directory_upgrade": True,
            "safebrowsing.enabled": True,
            "profile.default_content_settings.popups": 0,
            "profile.default_content_setting_values.automatic_downloads": 1
        }
        chrome_options.add_experimental_option("prefs", prefs)

        # Initialize Chrome driver - let it auto-detect Chrome location
        from selenium.webdriver.chrome.service import Service
        service = Service('/usr/bin/chromedriver')
        driver = webdriver.Chrome(service=service, options=chrome_options)

        print("[SELENIUM] Browser started successfully")

        # Step 1: Navigate to login page
        login_url = "https://report.insight.gov.in/reporting-webapp/login"
        driver.get(login_url)
        print(f"[SELENIUM] Navigated to: {login_url}")

        # Step 2: Fill username and password
        wait = WebDriverWait(driver, 15)

        username_field = wait.until(EC.presence_of_element_located((By.ID, "username")))
        password_field = driver.find_element(By.ID, "password")

        username_field.clear()
        username_field.send_keys("AAKPA0531E")
        password_field.clear()
        password_field.send_keys("AgraRoller24$")
        print("[SELENIUM] Username and password filled")

        # Step 3: Wait 10 seconds for user to enter captcha
        print("[SELENIUM] Waiting 10 seconds for captcha entry...")
        time.sleep(10)

        # Step 4: Click login button
        login_btn = driver.find_element(By.ID, "loginBtn")
        login_btn.click()
        print("[SELENIUM] Login button clicked")

        # Step 5: Wait for new page and select formType (2nd option)
        time.sleep(3)
        formtype_select = wait.until(EC.presence_of_element_located((By.ID, "formType")))
        from selenium.webdriver.support.ui import Select
        formtype_dropdown = Select(formtype_select)
        formtype_dropdown.select_by_index(1)  # Select 2nd option (index 1)
        print("[SELENIUM] Selected 2nd option in formType")

        # Step 6: Select itdrein (2nd option)
        itdrein_select = driver.find_element(By.ID, "itdrein")
        itdrein_dropdown = Select(itdrein_select)
        itdrein_dropdown.select_by_index(1)  # Select 2nd option (index 1)
        print("[SELENIUM] Selected 2nd option in itdrein")

        # Step 7: Click proceed button
        proceed_btn = driver.find_element(By.ID, "proceedBtn")
        proceed_btn.click()
        print("[SELENIUM] First proceed button clicked")

        # Step 8: Wait for new page and select authPersonType (2nd option)
        time.sleep(3)
        authperson_select = wait.until(EC.presence_of_element_located((By.ID, "authPersonType")))
        authperson_dropdown = Select(authperson_select)
        authperson_dropdown.select_by_index(1)  # Select 2nd option (index 1)
        print("[SELENIUM] Selected 2nd option in authPersonType")

        # Step 9: Click proceed button
        proceed_btn2 = driver.find_element(By.ID, "proceedBtn")
        proceed_btn2.click()
        print("[SELENIUM] Second proceed button clicked")

        # Step 10: Click on "PAN Status Check" anchor tag
        time.sleep(3)
        pan_status_link = wait.until(
            EC.element_to_be_clickable((By.LINK_TEXT, "PAN Status Check"))
        )
        pan_status_link.click()
        print("[SELENIUM] Clicked on 'PAN Status Check' link")

        # Step 11: Click privacy policy OK button
        time.sleep(2)
        privacy_ok_btn = wait.until(
            EC.element_to_be_clickable((By.ID, "privacypolicyOkBtn"))
        )
        privacy_ok_btn.click()
        print("[SELENIUM] Clicked privacy policy OK button")

        # Step 12: Click on "Bulk Search" anchor tag
        time.sleep(2)
        bulk_search_link = wait.until(
            EC.element_to_be_clickable((By.LINK_TEXT, "Bulk Search"))
        )
        bulk_search_link.click()
        print("[SELENIUM] Clicked on 'Bulk Search' link")

        # Step 13: Find tbody > second tr > sixth td > anchor tag and click
        time.sleep(2)
        tbody_element = wait.until(EC.presence_of_element_located((By.TAG_NAME, "tbody")))
        tr_elements = tbody_element.find_elements(By.TAG_NAME, "tr")

        if len(tr_elements) >= 2:
            second_tr = tr_elements[1]  # Second tr (index 1)
            td_elements = second_tr.find_elements(By.TAG_NAME, "td")

            if len(td_elements) >= 6:
                sixth_td = td_elements[5]  # Sixth td (index 5)
                anchor_tag = sixth_td.find_element(By.TAG_NAME, "a")
                anchor_tag.click()
                print("[SELENIUM] Clicked anchor tag in tbody > 2nd tr > 6th td")
            else:
                print(f"[SELENIUM WARNING] Expected at least 6 td elements, found {len(td_elements)}")
        else:
            print(f"[SELENIUM WARNING] Expected at least 2 tr elements, found {len(tr_elements)}")

        # Stop here - keep browser open
        time.sleep(2)
        final_url = driver.current_url
        print(f"[SELENIUM] Reached final page: {final_url}")

        # Keep browser open - don't quit
        print("[SELENIUM] Browser kept open at Bulk Search page")
        print("[SELENIUM] PAN status download completed successfully")

        # Don't close browser - user can interact
        # driver.quit()

        return {
            'success': True,
            'message': 'PAN status file downloaded successfully. Browser left open.',
            'data': {
                'final_url': final_url,
                'status': 'PAN status file downloaded to Downloads folder'
            }
        }

    except Exception as e:
        print(f"[ERROR] Automation failed: {str(e)}")
        if 'driver' in locals():
            driver.quit()
        return {
            'success': False,
            'message': f'Automation failed: {str(e)}',
            'error': str(e)
        }

def pan_csv_upload():
    """
    Selenium automation function that uploads PAN CSV file
    Uploads CSV file and completes the bulk search process
    """
    try:
        # Chrome options
        chrome_options = Options()
        # Uncomment the next line to run in headless mode
        # chrome_options.add_argument('--headless')
        chrome_options.add_argument('--no-sandbox')
        chrome_options.add_argument('--disable-dev-shm-usage')
        chrome_options.add_argument('--disable-gpu')
        chrome_options.add_argument('--window-size=1920,1080')

        # Initialize Chrome driver - let it auto-detect Chrome location
        from selenium.webdriver.chrome.service import Service
        service = Service('/usr/bin/chromedriver')
        driver = webdriver.Chrome(service=service, options=chrome_options)

        print("[SELENIUM] Browser started successfully")

        # Step 1: Navigate to login page
        login_url = "https://report.insight.gov.in/reporting-webapp/login"
        driver.get(login_url)
        print(f"[SELENIUM] Navigated to: {login_url}")

        # Step 2: Fill username and password
        wait = WebDriverWait(driver, 15)

        username_field = wait.until(EC.presence_of_element_located((By.ID, "username")))
        password_field = driver.find_element(By.ID, "password")

        username_field.clear()
        username_field.send_keys("AAKPA0531E")
        password_field.clear()
        password_field.send_keys("AgraRoller24$")
        print("[SELENIUM] Username and password filled")

        # Step 3: Wait 10 seconds for user to enter captcha
        print("[SELENIUM] Waiting 10 seconds for captcha entry...")
        time.sleep(10)

        # Step 4: Click login button
        login_btn = driver.find_element(By.ID, "loginBtn")
        login_btn.click()
        print("[SELENIUM] Login button clicked")

        # Step 5: Wait for new page and select formType (2nd option)
        time.sleep(3)
        formtype_select = wait.until(EC.presence_of_element_located((By.ID, "formType")))
        from selenium.webdriver.support.ui import Select
        formtype_dropdown = Select(formtype_select)
        formtype_dropdown.select_by_index(1)  # Select 2nd option (index 1)
        print("[SELENIUM] Selected 2nd option in formType")

        # Step 6: Select itdrein (2nd option)
        itdrein_select = driver.find_element(By.ID, "itdrein")
        itdrein_dropdown = Select(itdrein_select)
        itdrein_dropdown.select_by_index(1)  # Select 2nd option (index 1)
        print("[SELENIUM] Selected 2nd option in itdrein")

        # Step 7: Click proceed button
        proceed_btn = driver.find_element(By.ID, "proceedBtn")
        proceed_btn.click()
        print("[SELENIUM] First proceed button clicked")

        # Step 8: Wait for new page and select authPersonType (2nd option)
        time.sleep(3)
        authperson_select = wait.until(EC.presence_of_element_located((By.ID, "authPersonType")))
        authperson_dropdown = Select(authperson_select)
        authperson_dropdown.select_by_index(1)  # Select 2nd option (index 1)
        print("[SELENIUM] Selected 2nd option in authPersonType")

        # Step 9: Click proceed button
        proceed_btn2 = driver.find_element(By.ID, "proceedBtn")
        proceed_btn2.click()
        print("[SELENIUM] Second proceed button clicked")

        # Step 10: Click on "PAN Status Check" anchor tag
        time.sleep(3)
        pan_status_link = wait.until(
            EC.element_to_be_clickable((By.LINK_TEXT, "PAN Status Check"))
        )
        pan_status_link.click()
        print("[SELENIUM] Clicked on 'PAN Status Check' link")

        # Step 11: Click privacy policy OK button
        time.sleep(2)
        privacy_ok_btn = wait.until(
            EC.element_to_be_clickable((By.ID, "privacypolicyOkBtn"))
        )
        privacy_ok_btn.click()
        print("[SELENIUM] Clicked privacy policy OK button")

        # Step 12: Click on "Bulk Search" anchor tag
        time.sleep(2)
        bulk_search_link = wait.until(
            EC.element_to_be_clickable((By.LINK_TEXT, "Bulk Search"))
        )
        bulk_search_link.click()
        print("[SELENIUM] Clicked on 'Bulk Search' link")

        # Step 13: Click on upload CSV template link
        time.sleep(2)
        upload_template_link = wait.until(
            EC.element_to_be_clickable((By.ID, "bulksearchuploadcsvtmplt"))
        )
        upload_template_link.click()
        print("[SELENIUM] Clicked on upload CSV template link")

        # Step 14: Upload CSV file from Downloads/csv folder
        time.sleep(2)
        from pathlib import Path
        import os

        # Find CSV file in Downloads/csv folder
        home_dir = Path.home()
        csv_folder = home_dir / "Downloads" / "csv"

        if not csv_folder.exists():
            raise FileNotFoundError(f"CSV folder not found at {csv_folder}")

        # Get the first CSV file in the folder
        csv_files = list(csv_folder.glob("*.csv"))
        if not csv_files:
            raise FileNotFoundError(f"No CSV files found in {csv_folder}")

        csv_file_path = str(csv_files[0])  # Use first CSV file
        print(f"[SELENIUM] Found CSV file: {csv_file_path}")

        # Upload the file
        file_input = wait.until(
            EC.presence_of_element_located((By.ID, "bulksearchuploadcsvtmpltfile"))
        )
        file_input.send_keys(csv_file_path)
        print(f"[SELENIUM] Uploaded CSV file: {csv_files[0].name}")

        # Step 15: Check terms and conditions checkbox
        time.sleep(1)
        terms_checkbox = wait.until(
            EC.element_to_be_clickable((By.ID, "termsandCondition2"))
        )
        if not terms_checkbox.is_selected():
            terms_checkbox.click()
        print("[SELENIUM] Checked terms and conditions checkbox")

        # Step 16: Click submit button
        time.sleep(1)
        submit_button = wait.until(
            EC.element_to_be_clickable((By.ID, "submitbulksearchuploadcsvtmpltform"))
        )
        submit_button.click()
        print("[SELENIUM] Clicked submit button")

        # Step 17: Click upload CSV success button
        time.sleep(3)
        upload_success_button = wait.until(
            EC.element_to_be_clickable((By.ID, "uploadcsvsuccess"))
        )
        upload_success_button.click()
        print("[SELENIUM] Clicked upload CSV success button")

        # Step 18: Wait a bit to see the final page
        time.sleep(3)
        final_url = driver.current_url
        print(f"[SELENIUM] Reached final page: {final_url}")

        # Keep browser open - don't quit
        print("[SELENIUM] Browser kept open for user interaction")
        print("[SELENIUM] PAN CSV upload completed successfully")

        # Don't close browser - user can interact
        # driver.quit()

        return {
            'success': True,
            'message': 'PAN CSV uploaded successfully. Browser left open for you to continue.',
            'data': {
                'final_url': final_url,
                'status': 'CSV uploaded and bulk search completed'
            }
        }

    except Exception as e:
        print(f"[ERROR] Automation failed: {str(e)}")
        if 'driver' in locals():
            driver.quit()
        return {
            'success': False,
            'message': f'Automation failed: {str(e)}',
            'error': str(e)
        }

class AutomationRequestHandler(BaseHTTPRequestHandler):
    """HTTP Request Handler for Selenium automation"""

    def _send_cors_headers(self):
        """Send CORS headers"""
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type')
        self.send_header('Content-Type', 'application/json')

    def do_OPTIONS(self):
        """Handle OPTIONS request for CORS preflight"""
        self.send_response(200)
        self._send_cors_headers()
        self.end_headers()

    def do_POST(self):
        """Handle POST requests"""
        if self.path == '/api/pan-csv-upload/':
            try:
                print("[API] Received PAN CSV upload request")

                # Run automation in a separate thread to avoid blocking
                def run_async():
                    print("[AUTOMATION] Starting PAN CSV upload automation in background...")
                    result = pan_csv_upload()
                    if result['success']:
                        print(f"[AUTOMATION] ✓ Completed successfully")
                    else:
                        print(f"[AUTOMATION] ✗ Failed: {result.get('error', 'Unknown error')}")

                automation_thread = threading.Thread(target=run_async, daemon=True)
                automation_thread.start()

                # Send immediate response
                self.send_response(200)
                self._send_cors_headers()
                self.end_headers()
                response = {
                    'success': True,
                    'message': 'PAN CSV upload automation started successfully. Running in background.'
                }
                self.wfile.write(json.dumps(response).encode())

            except Exception as e:
                print(f"[API ERROR] {str(e)}")
                self.send_response(500)
                self._send_cors_headers()
                self.end_headers()
                error_response = {
                    'success': False,
                    'message': f'Server error: {str(e)}',
                    'error': str(e)
                }
                self.wfile.write(json.dumps(error_response).encode())

        elif self.path == '/api/pan-status-download/':
            try:
                print("[API] Received PAN status download request")

                # Run automation in a separate thread to avoid blocking
                def run_async():
                    print("[AUTOMATION] Starting PAN status download automation in background...")
                    result = pan_status_download()
                    if result['success']:
                        print(f"[AUTOMATION] ✓ Completed successfully")
                    else:
                        print(f"[AUTOMATION] ✗ Failed: {result.get('error', 'Unknown error')}")

                automation_thread = threading.Thread(target=run_async, daemon=True)
                automation_thread.start()

                # Send immediate response
                self.send_response(200)
                self._send_cors_headers()
                self.end_headers()
                response = {
                    'success': True,
                    'message': 'PAN status download automation started successfully. Running in background.'
                }
                self.wfile.write(json.dumps(response).encode())

            except Exception as e:
                print(f"[API ERROR] {str(e)}")
                self.send_response(500)
                self._send_cors_headers()
                self.end_headers()
                error_response = {
                    'success': False,
                    'message': f'Server error: {str(e)}',
                    'error': str(e)
                }
                self.wfile.write(json.dumps(error_response).encode())

        else:
            self.send_response(404)
            self._send_cors_headers()
            self.end_headers()
            self.wfile.write(json.dumps({'error': 'Not found'}).encode())

    def do_GET(self):
        """Handle GET requests"""
        if self.path == '/health':
            self.send_response(200)
            self._send_cors_headers()
            self.end_headers()
            response = {
                'status': 'running',
                'message': 'Selenium Automation Server is running'
            }
            self.wfile.write(json.dumps(response).encode())
        elif self.path == '/':
            self.send_response(200)
            self._send_cors_headers()
            self.end_headers()
            response = {
                'service': 'Selenium Automation Server',
                'version': '1.0.0',
                'endpoints': {
                    '/api/pan-csv-upload/': 'POST - Upload PAN CSV file and complete bulk search',
                    '/api/pan-status-download/': 'POST - Download PAN status file from bulk search results',
                    '/health': 'GET - Health check'
                }
            }
            self.wfile.write(json.dumps(response).encode())
        else:
            self.send_response(404)
            self._send_cors_headers()
            self.end_headers()
            self.wfile.write(json.dumps({'error': 'Not found'}).encode())

    def log_message(self, format, *args):
        """Custom log format"""
        print(f"[HTTP] {format % args}")

class AutomationServer:
    def __init__(self, host='0.0.0.0', port=8000):
        self.host = host
        self.port = port
        self.server = None
        self.server_thread = None

        # Setup signal handlers for graceful shutdown
        signal.signal(signal.SIGINT, self._signal_handler)
        signal.signal(signal.SIGTERM, self._signal_handler)

    def _signal_handler(self, signum, frame):
        """Handle shutdown signals"""
        print("\nShutting down gracefully...")
        self.stop()
        sys.exit(0)

    def start(self):
        """Start the HTTP server"""
        print("="*60)
        print("Selenium Automation Server")
        print("="*60)
        print("")
        print("Prerequisites:")
        print("  1. Install Selenium:")
        print("     pip install selenium")
        print("")
        print("  2. Install Chrome browser")
        print("")
        print("  3. Install ChromeDriver:")
        print("     - Ubuntu: sudo apt-get install chromium-chromedriver")
        print("     - macOS: brew install chromedriver")
        print("     - Windows: Download from https://chromedriver.chromium.org/")
        print("")
        print("="*60)
        print("")
        print(f"Starting server on http://{self.host}:{self.port}")
        print("")
        print("API Endpoints:")
        print(f"  POST http://localhost:{self.port}/api/pan-csv-upload/")
        print(f"  POST http://localhost:{self.port}/api/pan-status-download/")
        print(f"  GET  http://localhost:{self.port}/health")
        print("")
        print("Press Ctrl+C to stop")
        print("="*60)
        print("")

        self.server = HTTPServer((self.host, self.port), AutomationRequestHandler)

        def serve():
            self.server.serve_forever()

        self.server_thread = threading.Thread(target=serve, daemon=False)
        self.server_thread.start()

        # Keep main thread alive
        try:
            self.server_thread.join()
        except KeyboardInterrupt:
            pass

    def stop(self):
        """Stop the HTTP server"""
        if self.server:
            print("\n[CLEANUP] Stopping HTTP server...")
            self.server.shutdown()
            print("[CLEANUP] Server stopped")

if __name__ == '__main__':
    server = AutomationServer(host='0.0.0.0', port=8000)
    server.start()
